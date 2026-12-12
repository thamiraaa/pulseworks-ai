const { Pinecone } = require('@pinecone-database/pinecone');
const { OpenAI } = require('openai');

const pinecone = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class VectorService {
  constructor() {
    this.indexName = process.env.PINECONE_INDEX_NAME || 'pulseworks-documents';
  }

  async getIndex() {
    return pinecone.index(this.indexName);
  }

  async createEmbedding(text) {
    try {
      const response = await openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      console.error('Error creating embedding:', error);
      throw error;
    }
  }

  async upsertVectors(vectors) {
    try {
      const index = await this.getIndex();
      await index.upsert(vectors);
      return true;
    } catch (error) {
      console.error('Error upserting vectors:', error);
      throw error;
    }
  }

  async queryVectors(queryText, topK = 5) {
    try {
      const queryEmbedding = await this.createEmbedding(queryText);
      const index = await this.getIndex();

      const results = await index.query({
        vector: queryEmbedding,
        topK,
        includeMetadata: true,
      });

      return results.matches || [];
    } catch (error) {
      console.error('Error querying vectors:', error);
      throw error;
    }
  }

  async deleteVectors(ids) {
    try {
      const index = await this.getIndex();
      await index.deleteMany(ids);
      return true;
    } catch (error) {
      console.error('Error deleting vectors:', error);
      throw error;
    }
  }

  chunkText(text, chunkSize = 500, overlap = 50) {
    const chunks = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      chunks.push(text.substring(start, end));
      start = end - overlap;
    }

    return chunks;
  }
}

module.exports = new VectorService();
