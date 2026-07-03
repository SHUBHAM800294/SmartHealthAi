/**
 * AI Health Assistant Widget
 * Powered by Google Gemini via FastAPI backend
 * Supports multilingual chat, voice input, and proactive insights
 */

import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence }  from 'framer-motion'
import { useTranslation }           from 'react-i18next'
import ReactMarkdown                from 'react-markdown'
import toast                        from 'react-hot-toast'
import { aiAPI }                    from '../../services/apiService'
import { useAuth }                  from '../../context/AuthContext'
import clsx                         from 'clsx'
import {
  Bot, Send, Mic, MicOff, X, Maximize2, Minimize2,
  Loader2, Sparkles, RefreshCw, ChevronDown,
} from 'lucide-react'

// Quick Prompt Suggestions
const QUICK_PROMPTS = [
  'How many PHCs are critical today?',
  'Which medicine will run out first?',
  'Which hospital needs more doctors?',
  'Generate today\'s district summary',
  'Which PHC has maximum patient load?',
  'Medicines that should be redistributed?',
]

export default function AIWidget({ className }) {
  const { t, i18n }    = useTranslation()
  const { profile }    = useAuth()

  const [isOpen,     setIsOpen]     = useState(false)
  const [expanded,   setExpanded]   = useState(false)
  const [messages,   setMessages]   = useState([])
  const [input,      setInput]      = useState('')
  const [loading,    setLoading]    = useState(false)
  const [isListening,setIsListening]= useState(false)

  const messagesEndRef = useRef(null)
  const inputRef       = useRef(null)
  const recognitionRef = useRef(null)

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Add initial greeting
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{
        id:   Date.now(),
        role: 'assistant',
        content: `👋 **Namaste!** I'm your AI Health Operations Assistant for ${profile?.healthCenterId ? 'your health centre' : 'the district'}.\n\nI can help you with:\n- 📊 Real-time operational insights\n- 💊 Medicine shortage predictions\n- 🏥 PHC/CHC performance analysis\n- 📋 Generating reports\n- 🔔 Alert explanations\n\nHow can I assist you today?`,
        timestamp: new Date(),
      }])
    }
  }, [isOpen])

  // Speech Recognition
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser')
      return
    }

    const recognition        = new SpeechRecognition()
    recognitionRef.current   = recognition
    recognition.continuous   = false
    recognition.interimResults = false
    recognition.lang         = i18n.language === 'hi' ? 'hi-IN' : 'en-IN'

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript
      setInput(transcript)
      setIsListening(false)
    }
    recognition.onerror = () => setIsListening(false)
    recognition.onend   = () => setIsListening(false)

    recognition.start()
    setIsListening(true)
  }

  const stopListening = () => {
    recognitionRef.current?.stop()
    setIsListening(false)
  }

  const sendMessage = async (text = input) => {
    const trimmed = text.trim()
    if (!trimmed || loading) return

    const userMsg = { id: Date.now(), role: 'user', content: trimmed, timestamp: new Date() }
    setMessages((m) => [...m, userMsg])
    setInput('')
    setLoading(true)

    try {
      // Build conversation history for context
      const history = messages.slice(-10).map((m) => ({
        role:    m.role,
        content: m.content,
      }))
      history.push({ role: 'user', content: trimmed })

      const response = await aiAPI.chat(history, i18n.language)

      const assistantMsg = {
        id:        Date.now() + 1,
        role:      'assistant',
        content:   response.reply || response.message || 'I could not process that request.',
        timestamp: new Date(),
      }
      setMessages((m) => [...m, assistantMsg])
    } catch (err) {
      const errMsg = {
        id:        Date.now() + 1,
        role:      'assistant',
        content:   `⚠️ I'm having trouble connecting to the AI service. Please check your connection.\n\nError: ${err.message}`,
        timestamp: new Date(),
        isError:   true,
      }
      setMessages((m) => [...m, errMsg])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearChat = () => {
    setMessages([])
    setTimeout(() => setIsOpen(false), 100)
    setTimeout(() => setIsOpen(true), 150)
  }

  return (
    <div className={clsx('relative', className)}>
      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0,  scale: 1 }}
            exit={{  opacity: 0, y: 20, scale: 0.95 }}
            className={clsx(
              'absolute bottom-full mb-4 right-0',
              'bg-white dark:bg-dark-surface rounded-2xl shadow-card-lg',
              'border border-neutral-100 dark:border-dark-border',
              'flex flex-col overflow-hidden z-50',
              expanded ? 'w-[520px] h-[600px]' : 'w-[380px] h-[480px]'
            )}
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-100 dark:border-dark-border
                            bg-gradient-to-r from-primary-600 to-primary-700">
              <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">{t('ai.assistant')}</p>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-success-400 rounded-full" />
                  <p className="text-xs text-primary-200">Gemini AI • Online</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setExpanded((v) => !v)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors"
                >
                  {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={clearChat}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={clsx(
                    'flex gap-2',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <Bot className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                    </div>
                  )}
                  <div className={clsx(
                    'max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm',
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white rounded-tr-sm'
                      : msg.isError
                        ? 'bg-danger-50 dark:bg-danger-900/20 text-danger-800 dark:text-danger-300 border border-danger-200 dark:border-danger-800 rounded-tl-sm'
                        : 'bg-neutral-100 dark:bg-dark-bg text-neutral-800 dark:text-neutral-200 rounded-tl-sm'
                  )}>
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown className="ai-message prose-sm">
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                    <p className={clsx(
                      'text-[10px] mt-1',
                      msg.role === 'user'
                        ? 'text-primary-200 text-right'
                        : 'text-neutral-400 dark:text-neutral-500'
                    )}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}

              {/* Thinking indicator */}
              {loading && (
                <div className="flex gap-2 justify-start">
                  <div className="w-7 h-7 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div className="bg-neutral-100 dark:bg-dark-bg rounded-2xl rounded-tl-sm px-4 py-3">
                    <div className="ai-thinking">
                      <span /><span /><span />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts */}
            {messages.length <= 1 && (
              <div className="px-4 pb-2">
                <div className="flex gap-1.5 flex-wrap">
                  {QUICK_PROMPTS.slice(0, 3).map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      className="text-xs px-2.5 py-1.5 bg-primary-50 dark:bg-primary-900/20
                                 text-primary-700 dark:text-primary-400 rounded-lg
                                 hover:bg-primary-100 dark:hover:bg-primary-900/30
                                 transition-colors border border-primary-200 dark:border-primary-800"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="px-4 py-3 border-t border-neutral-100 dark:border-dark-border">
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t('ai.askQuestion')}
                  className="flex-1 input py-2 resize-none text-sm max-h-24"
                  style={{ overflowY: 'auto' }}
                />
                {/* Voice Input */}
                <button
                  type="button"
                  onClick={isListening ? stopListening : startListening}
                  className={clsx(
                    'p-2 rounded-xl transition-colors flex-shrink-0',
                    isListening
                      ? 'bg-danger-100 text-danger-600 dark:bg-danger-900/20 animate-pulse'
                      : 'bg-neutral-100 dark:bg-dark-border text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-dark-border'
                  )}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                {/* Send */}
                <button
                  type="button"
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  className="p-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700
                             disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                >
                  {loading
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Send className="w-4 h-4" />
                  }
                </button>
              </div>
              <p className="text-[10px] text-neutral-400 text-center mt-1.5">
                Powered by Google Gemini Pro
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{   scale: 0.95 }}
        onClick={() => setIsOpen((v) => !v)}
        className={clsx(
          'relative w-14 h-14 rounded-2xl shadow-glow-blue flex items-center justify-center transition-colors',
          isOpen
            ? 'bg-neutral-100 dark:bg-dark-border text-neutral-600 dark:text-neutral-400'
            : 'bg-gradient-to-br from-primary-500 to-primary-700 text-white'
        )}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div key="close" initial={{ rotate: -90 }} animate={{ rotate: 0 }} exit={{ rotate: 90 }}>
              <ChevronDown className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ rotate: 90 }} animate={{ rotate: 0 }} exit={{ rotate: -90 }}>
              <Sparkles className="w-6 h-6" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pulse ring */}
        {!isOpen && (
          <span className="absolute inset-0 rounded-2xl bg-primary-400 animate-ping opacity-25" />
        )}
      </motion.button>
    </div>
  )
}
