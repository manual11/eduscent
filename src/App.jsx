import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'

function App() {
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(false)

  // Fetch messages when the page loads
  useEffect(() => {
    async function fetchMessages() {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false })
      
      if (error) {
        console.error('Error fetching messages:', error)
      } else {
        setMessages(data)
      }
    }
    fetchMessages()
  }, [])

  // Send a new message
  async function handleSubmit(e) {
    e.preventDefault()
    if (!newMessage.trim()) return
    
    setLoading(true)
    const { error } = await supabase
      .from('messages')
      .insert([{ content: newMessage }])
    
    if (error) {
      console.error('Error inserting message:', error)
    } else {
      setNewMessage('')
      // Refresh messages
      const { data } = await supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: false })
      setMessages(data)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-blue-600 mb-8 text-center">
          Eduscent - Supabase Connected! 🚀
        </h1>
        
        {/* Input form */}
        <form onSubmit={handleSubmit} className="mb-8 flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a test message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Sending...' : 'Send'}
          </button>
        </form>

        {/* Messages list */}
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="bg-white p-4 rounded-lg shadow-sm border border-gray-200"
            >
              <p className="text-gray-800">{msg.content}</p>
              <p className="text-xs text-gray-400 mt-1">
                {new Date(msg.created_at).toLocaleString()}
              </p>
            </div>
          ))}
          {messages.length === 0 && (
            <p className="text-gray-400 text-center">No messages yet. Send one!</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default App