import { useEffect, useRef, useState } from 'react'
import { computeSimilarity, gradeSimilarity } from '../utils/pronunciation.js'

// Wraps the browser SpeechRecognition API (with a type-to-answer fallback) and
// grades the result against a target word using string similarity.
export function useVoiceAttempt(targetWord, onGraded) {
  const [supported, setSupported] = useState(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition))
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [grade, setGrade] = useState(null)
  const [fallbackInput, setFallbackInput] = useState('')
  const [error, setError] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort() } catch (_) {}
      }
    }
  }, [])

  function gradeAnswer(answer) {
    const score = computeSimilarity(answer, targetWord)
    const g = gradeSimilarity(score)
    setGrade(g)
    onGraded?.(g, score)
  }

  function start() {
    setError('')
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.continuous = false
    recognition.lang = 'en-US'
    recognition.interimResults = false

    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)

    recognition.onresult = (e) => {
      const heard = e.results[0][0].transcript.trim()
      setTranscript(heard)
      gradeAnswer(heard)
    }

    recognition.onerror = (e) => {
      setListening(false)
      if (e.error === 'aborted') return
      if (e.error === 'no-speech') {
        setError("We didn't hear anything. Tap the mic and try again.")
        return
      }
      // Mic blocked, missing, or speech service unreachable: switch to typing
      setError("The microphone isn't available. Type the word instead.")
      setSupported(false)
    }

    recognition.start()
  }

  function submitFallback() {
    if (!fallbackInput.trim()) return
    setTranscript(fallbackInput.trim())
    gradeAnswer(fallbackInput.trim())
  }

  function reset() {
    setListening(false)
    setTranscript('')
    setGrade(null)
    setFallbackInput('')
    setError('')
  }

  return { supported, listening, transcript, grade, error, fallbackInput, setFallbackInput, start, submitFallback, reset }
}
