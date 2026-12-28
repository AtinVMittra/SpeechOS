import { useEffect, useRef, useState } from 'react'
import { useVoiceAttempt } from '../../hooks/useVoiceAttempt.js'
import XpPopup from '../XpPopup.jsx'

const RUNNER_GRADE_CONFIG = {
  A: { xp: 30, msg: 'Perfect leap!', outcome: 'success' },
  B: { xp: 20, msg: 'Nice clear!', outcome: 'success' },
  C: { xp: 10, msg: 'So close — on to the next one!', outcome: 'fail' },
  D: { xp: 5, msg: 'Tripped — try the next one!', outcome: 'fail' },
}

function ResultPips({ scores }) {
  return (
    <div className="flex gap-1 flex-wrap justify-center">
      {scores.map((g, i) => (
        <span
          key={i}
          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
            RUNNER_GRADE_CONFIG[g].outcome === 'success'
              ? 'bg-emerald-100 text-emerald-600'
              : 'bg-red-100 text-red-500'
          }`}
        >
          {RUNNER_GRADE_CONFIG[g].outcome === 'success' ? '✓' : '✗'}
        </span>
      ))}
    </div>
  )
}

export default function SoundRunner({ exercise, onComplete }) {
  const words = exercise.words || exercise.cards || []
  const [index, setIndex] = useState(0)
  const [scores, setScores] = useState([])
  const [charAnim, setCharAnim] = useState(null) // null | 'success' | 'fail'
  const [hoopAnim, setHoopAnim] = useState('hoopEnter 0.6s ease-out both')
  const [pendingXp, setPendingXp] = useState(0)
  const [showXpPopup, setShowXpPopup] = useState(false)
  const [done, setDone] = useState(false)
  const [isReplay, setIsReplay] = useState(false) // replays don't earn XP
  const timeoutRef = useRef(null)

  const word = words[index]

  function handleGraded(grade) {
    const config = RUNNER_GRADE_CONFIG[grade]
    setScores(s => [...s, grade])
    setPendingXp(config.xp)
    setShowXpPopup(!isReplay)
    setCharAnim(config.outcome)
    setHoopAnim(config.outcome === 'success' ? 'hoopClear 0.7s ease-out forwards' : 'hoopFall 0.7s ease-out forwards')

    timeoutRef.current = setTimeout(() => {
      const totalXp = [...scores, grade].reduce((sum, g) => sum + RUNNER_GRADE_CONFIG[g].xp, 0)
      if (index + 1 >= words.length) {
        onComplete(totalXp)
        setDone(true)
      } else {
        reset()
        setCharAnim(null)
        setHoopAnim('hoopEnter 0.6s ease-out both')
        setIndex(i => i + 1)
      }
    }, config.outcome === 'success' ? 1000 : 850)
  }

  const { supported, listening, transcript, grade, error, fallbackInput, setFallbackInput, start, submitFallback, reset } =
    useVoiceAttempt(word?.word, handleGraded)

  useEffect(() => () => clearTimeout(timeoutRef.current), [])

  function restart() {
    clearTimeout(timeoutRef.current)
    setIndex(0)
    setScores([])
    setCharAnim(null)
    setHoopAnim('hoopEnter 0.6s ease-out both')
    setDone(false)
    setIsReplay(true)
    setShowXpPopup(false)
    reset()
  }

  if (words.length === 0) {
    return <div className="p-6 text-sm text-slate-400 text-center">No words for this exercise.</div>
  }

  if (done) {
    const cleared = scores.filter(g => RUNNER_GRADE_CONFIG[g].outcome === 'success').length
    const accuracy = Math.round((cleared / scores.length) * 100)
    const totalXp = scores.reduce((sum, g) => sum + RUNNER_GRADE_CONFIG[g].xp, 0)
    const color = accuracy >= 80 ? 'text-emerald-500' : accuracy >= 60 ? 'text-amber-500' : 'text-red-500'
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-6 text-center min-h-[280px]">
        <div className="text-5xl">{accuracy >= 80 ? '🏆' : accuracy >= 50 ? '🎽' : '💪'}</div>
        <div className={`text-5xl font-bold ${color}`}>{accuracy}%</div>
        <p className="text-sm text-slate-500">{cleared} / {scores.length} hoops cleared{!isReplay && ` · +${totalXp} XP`}</p>
        <ResultPips scores={scores} />
        <button
          onClick={restart}
          className="mt-2 text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-xl transition-colors"
        >
          Run Again
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 relative">
      {showXpPopup && <XpPopup xpAmount={pendingXp} onDone={() => setShowXpPopup(false)} />}

      {exercise.instruction && <p className="text-sm text-slate-600 leading-relaxed">{exercise.instruction}</p>}

      {/* Progress */}
      <div className="w-full flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-400 rounded-full transition-all duration-300"
            style={{ width: `${(index / words.length) * 100}%` }}
          />
        </div>
        <span className="text-xs text-slate-400 tabular-nums">{index + 1}/{words.length}</span>
      </div>

      {/* Runner scene */}
      <div className="relative w-full h-[190px] rounded-2xl overflow-hidden bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-50 border border-sky-100">
        {/* Ground */}
        <div
          className="absolute bottom-0 left-0 right-0 h-10 bg-emerald-300 border-t-4 border-emerald-400"
          style={{
            backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.25) 0 8px, transparent 8px 16px)',
            animation: 'groundScroll 0.8s linear infinite',
          }}
        />

        {/* Hoop + word label */}
        <div
          key={index}
          className="absolute bottom-9 left-[52%] flex flex-col items-center"
          style={{ animation: hoopAnim }}
        >
          <div className="mb-1 px-2.5 py-1 rounded-full bg-white shadow-sm border border-violet-200 flex items-center gap-1 whitespace-nowrap">
            {word.emoji && <span className="text-base leading-none">{word.emoji}</span>}
            <span className="text-sm font-bold text-slate-800">{word.word}</span>
          </div>
          <div className="w-14 h-14 rounded-full border-[6px] border-violet-400 bg-white/30" />

          {/* Confetti burst on success */}
          {charAnim === 'success' && (
            <div className="absolute inset-0 pointer-events-none">
              {['🎉', '✨', '⭐', '🎊', '✨', '⭐'].map((e, i) => (
                <span
                  key={i}
                  className="absolute left-1/2 top-1/2 text-sm"
                  style={{
                    '--dx': `${(i - 2.5) * 16}px`,
                    '--dy': `${-24 - (i % 3) * 10}px`,
                    animation: 'confettiBurst 0.7s ease-out forwards',
                  }}
                >
                  {e}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Character */}
        <div
          className="absolute bottom-8 left-[16%] text-5xl leading-none select-none"
          style={{
            animation: charAnim === 'success'
              ? 'runnerJump 1s ease-in-out'
              : charAnim === 'fail'
                ? 'runnerStumble 0.85s ease-in-out'
                : 'runnerBounce 0.6s ease-in-out infinite',
          }}
        >
          🐰
        </div>
      </div>

      {/* Grade banner */}
      {grade && (
        <p className={`text-center text-sm font-semibold ${RUNNER_GRADE_CONFIG[grade].outcome === 'success' ? 'text-emerald-600' : 'text-red-500'}`}>
          {RUNNER_GRADE_CONFIG[grade].msg}
          {transcript && <span className="text-slate-400 font-normal"> — heard "{transcript}"</span>}
        </p>
      )}

      {/* Mic / fallback controls */}
      {!grade && (
        <div className="text-center space-y-3">
          {word.hint && <p className="text-sm font-medium text-violet-600">{word.hint}</p>}
          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          {supported ? (
            <>
              {listening && (
                <div className="flex items-center justify-center gap-1 h-8">
                  {[0, 1, 2, 3, 4].map(i => (
                    <div
                      key={i}
                      className="w-1.5 rounded-full bg-orange-500"
                      style={{ animation: 'audioBar 0.8s ease-in-out infinite', animationDelay: `${i * 0.12}s`, height: '26px' }}
                    />
                  ))}
                </div>
              )}
              {!listening && (
                <p className="text-sm text-slate-400">Say <span className="font-semibold text-slate-600">"{word.word}"</span> to jump the hoop</p>
              )}
              <button
                onClick={start}
                disabled={listening}
                className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center transition-all shadow-lg ${
                  listening ? 'bg-red-500 scale-110 cursor-not-allowed' : 'bg-orange-500 hover:bg-orange-600 hover:scale-105'
                }`}
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={fallbackInput}
                onChange={e => setFallbackInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && submitFallback()}
                placeholder={`Type "${word.word}"`}
                className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                onClick={submitFallback}
                className="bg-orange-500 text-white text-sm font-medium px-4 rounded-xl hover:bg-orange-600"
              >
                Go
              </button>
            </div>
          )}
        </div>
      )}

      {scores.length > 0 && <ResultPips scores={scores} />}
    </div>
  )
}
