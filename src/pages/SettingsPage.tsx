export default function SettingsPage() {
  const field = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400'

  return (
    <>
      <h1 className="text-xl font-bold text-gray-800 mb-6">Settings</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm max-w-lg flex flex-col gap-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Workspace Name</label>
          <input className={field} defaultValue={import.meta.env.VITE_APP_NAME ?? 'PulseWorks AI'} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">API Base URL</label>
          <input className={field} defaultValue={import.meta.env.VITE_API_BASE_URL ?? ''} />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Enable RAG</p>
            <p className="text-xs text-gray-400">AI document retrieval</p>
          </div>
          <input type="checkbox" defaultChecked={import.meta.env.VITE_ENABLE_RAG === 'true'} className="w-4 h-4 accent-indigo-600" />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Enable Realtime</p>
            <p className="text-xs text-gray-400">Live collaboration features</p>
          </div>
          <input type="checkbox" defaultChecked={import.meta.env.VITE_ENABLE_REALTIME === 'true'} className="w-4 h-4 accent-indigo-600" />
        </div>
        <button className="self-start px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition-colors">
          Save Changes
        </button>
      </div>
    </>
  )
}
