import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiRequest } from '../../lib/api/client'

type QuestionType = 'single_choice' | 'multiple_choice' | 'true_false'
type OptionDraft = { id: string; label: string; is_correct: boolean }
type QuestionDraft = { id: string; prompt: string; type: QuestionType; options: OptionDraft[] }

function makeQuestion(): QuestionDraft {
  return {
    id: crypto.randomUUID(),
    prompt: '',
    type: 'single_choice',
    options: [
      { id: crypto.randomUUID(), label: '', is_correct: true },
      { id: crypto.randomUUID(), label: '', is_correct: false },
    ],
  }
}

export function QuizBuilderPage() {
  const { courseId = '' } = useParams()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [passingScore, setPassingScore] = useState(70)
  const [isPublished, setIsPublished] = useState(false)
  const [questions, setQuestions] = useState<QuestionDraft[]>([makeQuestion()])
  const [error, setError] = useState('')

  const create = useMutation({
    mutationFn: () => apiRequest('/courses/' + courseId + '/quizzes', {
      method: 'POST',
      body: {
        title,
        description: description || null,
        passing_score: passingScore,
        is_published: isPublished,
        questions,
      },
    }),
    onSuccess: () => navigate('/teacher/courses/' + courseId),
  })

  function updateQuestion(questionId: string, update: Partial<QuestionDraft>) {
    setQuestions((current) => current.map((question) =>
      question.id === questionId ? { ...question, ...update } : question,
    ))
  }

  function updateOption(questionId: string, optionId: string, update: Partial<OptionDraft>) {
    setQuestions((current) => current.map((question) => {
      if (question.id !== questionId) return question
      return {
        ...question,
        options: question.options.map((option) => {
          if (option.id !== optionId) return option
          const next = { ...option, ...update }
          if (update.is_correct && question.type !== 'multiple_choice') {
            return next
          }
          return next
        }).map((option) => {
          if (update.is_correct && question.type !== 'multiple_choice' && option.id !== optionId) {
            return { ...option, is_correct: false }
          }
          return option
        }),
      }
    }))
  }

  function changeQuestionType(questionId: string, type: QuestionType) {
    setQuestions((current) => current.map((question) => {
      if (question.id !== questionId) return question
      const sourceOptions = type === 'true_false' ? question.options.slice(0, 2) : question.options
      const options = sourceOptions.map((option, index) => ({
        ...option,
        is_correct: index === 0,
      }))
      return { ...question, type, options }
    }))
  }

  function addOption(questionId: string) {
    setQuestions((current) => current.map((question) =>
      question.id === questionId && question.options.length < 6
        ? { ...question, options: [...question.options, { id: crypto.randomUUID(), label: '', is_correct: false }] }
        : question,
    ))
  }

  function removeOption(questionId: string, optionId: string) {
    setQuestions((current) => current.map((question) =>
      question.id === questionId && question.options.length > 2
        ? { ...question, options: question.options.filter((option) => option.id !== optionId) }
        : question,
    ))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const invalid = questions.some((question) =>
      !question.prompt.trim() ||
      question.options.some((option) => !option.label.trim()) ||
      !question.options.some((option) => option.is_correct) ||
      (question.type !== 'multiple_choice' && question.options.filter((option) => option.is_correct).length !== 1),
    )
    if (invalid) {
      setError('Vérifiez chaque question : énoncé, choix et bonne réponse.')
      return
    }
    create.mutate()
  }

  return (
    <section className="page-wrap catalog-page">
      <Link to={'/teacher/courses/' + courseId} className="eyebrow"><ArrowLeft size={15} /> Retour au cours</Link>
      <div className="eyebrow">Studio formateur · Évaluation</div>
      <h1>Créer une évaluation.</h1>
      <p className="page-lead">Rédigez les questions et définissez les réponses attendues. Les bonnes réponses ne seront jamais envoyées à l’apprenant avant sa correction.</p>

      <form className="editor-card quiz-builder-form" onSubmit={submit}>
        <label className="field-label">Titre de l’évaluation
          <input required minLength={3} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex. : Les fondamentaux du web" />
        </label>
        <label className="field-label">Description
          <textarea rows={3} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Présentez brièvement cette évaluation." />
        </label>
        <div className="editor-fields">
          <label className="field-label">Seuil de réussite (%)
            <input type="number" min={1} max={100} value={passingScore} onChange={(event) => setPassingScore(Number(event.target.value))} />
          </label>
          <label className="publish-toggle"><input type="checkbox" checked={isPublished} onChange={(event) => setIsPublished(event.target.checked)} /> Publier dès l’enregistrement</label>
        </div>

        <div className="quiz-builder-heading">
          <div><h2>Questions</h2><p>{questions.length} question(s) dans cette évaluation</p></div>
          <button type="button" className="button button-quiet" onClick={() => setQuestions((current) => [...current, makeQuestion()])}><Plus size={16} /> Ajouter une question</button>
        </div>

        {questions.map((question, index) => (
          <fieldset className="question-card quiz-builder-question" key={question.id}>
            <legend>Question {index + 1}</legend>
            <div className="editor-fields">
              <label className="field-label">Type de question
                <select value={question.type} onChange={(event) => changeQuestionType(question.id, event.target.value as QuestionType)}>
                  <option value="single_choice">Choix unique</option>
                  <option value="multiple_choice">Choix multiples</option>
                  <option value="true_false">Vrai ou faux</option>
                </select>
              </label>
              {questions.length > 1 && <button type="button" className="button button-quiet" onClick={() => setQuestions((current) => current.filter((item) => item.id !== question.id))}><Trash2 size={15} /> Supprimer</button>}
            </div>
            <label className="field-label">Énoncé
              <textarea required rows={2} maxLength={500} value={question.prompt} onChange={(event) => updateQuestion(question.id, { prompt: event.target.value })} placeholder="Écrivez la question…" />
            </label>
            <div className="quiz-builder-options">
              <div className="eyebrow">Choix de réponse · cochez la ou les bonnes réponses</div>
              {question.options.map((option) => (
                <div className="quiz-builder-option" key={option.id}>
                  <input aria-label="Texte du choix" required maxLength={160} value={option.label} onChange={(event) => updateOption(question.id, option.id, { label: event.target.value })} placeholder="Texte du choix" />
                  <label><input type="checkbox" checked={option.is_correct} onChange={(event) => updateOption(question.id, option.id, { is_correct: event.target.checked })} /> Bonne réponse</label>
                  {question.options.length > 2 && <button type="button" className="icon-button" aria-label="Supprimer ce choix" onClick={() => removeOption(question.id, option.id)}><Trash2 size={15} /></button>}
                </div>
              ))}
              {question.options.length < 6 && question.type !== 'true_false' && <button type="button" className="button button-quiet" onClick={() => addOption(question.id)}><Plus size={15} /> Ajouter un choix</button>}
            </div>
          </fieldset>
        ))}

        {error && <p className="form-message" role="alert">{error}</p>}
        {create.isError && <p className="form-message" role="alert">{create.error instanceof Error ? create.error.message : 'Impossible de créer cette évaluation.'}</p>}
        <div className="builder-actions">
          <button className="button button-primary" disabled={create.isPending}><Save size={16} />{create.isPending ? 'Enregistrement…' : 'Enregistrer l’évaluation'}</button>
          <Link className="button button-quiet" to={'/teacher/courses/' + courseId}>Annuler</Link>
        </div>
      </form>
    </section>
  )
}
