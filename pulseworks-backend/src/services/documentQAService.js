const { OpenAI } = require('openai');
const vectorService = require('./vectorService');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class DocumentQAService {
  async generateAnswer(question, documentChunks) {
    try {
      const context = documentChunks.map((chunk) => chunk.metadata?.text || '').join('\n\n');

      const systemPrompt = `You are a helpful AI assistant that answers questions about documents. 
Use the provided document context to answer questions accurately and concisely.
If the answer is not found in the document, say "I couldn't find information about this in the document."`;

      const userPrompt = `Document context:\n${context}\n\nQuestion: ${question}`;

      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('Error generating answer:', error);
      throw error;
    }
  }

  async generateSummary(text) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a document summarization expert. Create a concise, informative summary.',
          },
          {
            role: 'user',
            content: `Please summarize the following document:\n\n${text}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('Error generating summary:', error);
      throw error;
    }
  }

  async generateSuggestedQuestions(text) {
    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content:
              'You are a question generation expert. Generate 5 relevant questions that could be asked about the provided document. Return only the questions, one per line.',
          },
          {
            role: 'user',
            content: `Generate suggested questions for this document:\n\n${text}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });

      const questionsText = response.choices[0].message.content;
      return questionsText.split('\n').filter((q) => q.trim().length > 0);
    } catch (error) {
      console.error('Error generating suggested questions:', error);
      throw error;
    }
  }

  async processDocumentForQA(documentText, documentId) {
    try {
      // Chunk the text
      const chunks = vectorService.chunkText(documentText, 500, 50);

      // Create vectors for each chunk
      const vectors = [];

      for (let i = 0; i < chunks.length; i++) {
        const embedding = await vectorService.createEmbedding(chunks[i]);
        vectors.push({
          id: `${documentId}-chunk-${i}`,
          values: embedding,
          metadata: {
            documentId,
            chunkIndex: i,
            text: chunks[i],
          },
        });
      }

      // Upsert vectors to Pinecone
      await vectorService.upsertVectors(vectors);

      // Extract metadata
      const wordCount = documentText.split(/\s+/).length;
      const pageCount = Math.ceil(documentText.length / 3000); // Approximate

      return {
        vectorIds: vectors.map((v) => v.id),
        metadata: {
          wordCount,
          pageCount,
          chunkCount: chunks.length,
        },
      };
    } catch (error) {
      console.error('Error processing document for QA:', error);
      throw error;
    }
  }

  async answerQuestion(question, documentId) {
    try {
      // Query vectors
      const relatedChunks = await vectorService.queryVectors(question, 5);

      if (relatedChunks.length === 0) {
        return 'I could not find relevant information in the document to answer this question.';
      }

      // Generate answer based on related chunks
      const answer = await this.generateAnswer(question, relatedChunks);

      return answer;
    } catch (error) {
      console.error('Error answering question:', error);
      throw error;
    }
  }
}

module.exports = new DocumentQAService();
