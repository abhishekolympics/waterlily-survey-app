export interface Submission {
  id: number
  surveySlug: string
  surveyTitle: string
  createdAt: string
}

export interface SubmissionDetail extends Submission {
  answers: {
    key: string
    label: string
    type: string
    value: string | number | string[] | null
  }[]
}

/** The server's UTC timestamp in the reader's own time zone and format. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
