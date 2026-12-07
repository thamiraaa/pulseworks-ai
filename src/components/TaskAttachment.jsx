import { useRef, useState } from 'react'

export default function TaskAttachment({ taskId, onUploaded }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const inputRef = useRef()

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Only image files are allowed')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5MB limit')
      return
    }

    setError(null)
    setUploading(true)

    const formData = new FormData()
    formData.append('attachment', file)

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/upload/${taskId}`,
        { method: 'POST', body: formData, credentials: 'include' }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      onUploaded?.(data.data)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      inputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-600">Attach Image (max 5MB)</label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        disabled={uploading}
        className="text-xs text-gray-600 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:text-xs hover:file:bg-indigo-100"
      />
      {uploading && <p className="text-xs text-indigo-500 animate-pulse">Uploading...</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
