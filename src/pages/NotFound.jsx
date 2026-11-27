import { Link } from 'react-router-dom'
export default function NotFound() {
  return <div className="grid place-items-center py-24 text-center"><div><div className="text-5xl font-semibold text-peach">404</div><p className="mt-2 text-mute">That page doesn't exist.</p><Link to="/" className="mt-4 inline-block rounded-full bg-peach px-5 py-2 text-sm font-medium text-black">Back to Home</Link></div></div>
}
