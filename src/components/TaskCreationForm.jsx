import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { taskSchema } from '../schemas/taskSchema'

const field = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400'
const err = 'text-xs text-red-500 mt-0.5'

export default function TaskCreationForm({ onSubmit, onCancel }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(taskSchema),
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div>
        <input {...register('title')} placeholder="Task title" className={field} />
        {errors.title && <p className={err}>{errors.title.message}</p>}
      </div>
      <div>
        <textarea {...register('description')} placeholder="Description" rows={3} className={field} />
        {errors.description && <p className={err}>{errors.description.message}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <select {...register('priority')} className={field}>
            <option value="">Priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          {errors.priority && <p className={err}>{errors.priority.message}</p>}
        </div>
        <div>
          <select {...register('status')} className={field}>
            <option value="">Status</option>
            <option value="todo">Todo</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          {errors.status && <p className={err}>{errors.status.message}</p>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <input {...register('assignee')} placeholder="Assignee" className={field} />
          {errors.assignee && <p className={err}>{errors.assignee.message}</p>}
        </div>
        <div>
          <input {...register('dueDate')} type="date" className={field} />
          {errors.dueDate && <p className={err}>{errors.dueDate.message}</p>}
        </div>
      </div>
      <div className="flex gap-3 justify-end">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm rounded-lg border border-gray-300 hover:bg-gray-50">
          Cancel
        </button>
        <button type="submit" className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
          Create Task
        </button>
      </div>
    </form>
  )
}
