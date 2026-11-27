import { useFetch } from '../api/useFetch'

type Activity = { id: number; userId: number; title: string; completed: boolean }

export default function AnalyticsPage() {
  const { data, loading, error } = useFetch<Activity[]>('https://jsonplaceholder.typicode.com/todos?_limit=8')

  return (
    <>
      <h1 className="text-xl font-bold text-gray-800 mb-6">Analytics</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[{ label: 'Total Tasks', value: 24 }, { label: 'Completed', value: 9 }, { label: 'In Progress', value: 15 }].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-3xl font-bold text-indigo-600 mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h2 className="font-semibold text-gray-700 mb-4">Recent Activity <span className="text-xs text-gray-400 font-normal">(via external API)</span></h2>

        {loading && <p className="text-sm text-gray-400 animate-pulse">Loading activity...</p>}
        {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

        {data && (
          <ul className="flex flex-col gap-2">
            {data.map((item) => (
              <li key={item.id} className="flex items-center gap-3 text-sm text-gray-700">
                <span className={`w-2 h-2 rounded-full shrink-0 ${item.completed ? 'bg-emerald-500' : 'bg-yellow-400'}`} />
                <span className="flex-1 truncate">{item.title}</span>
                <span className="text-xs text-gray-400">User {item.userId}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
