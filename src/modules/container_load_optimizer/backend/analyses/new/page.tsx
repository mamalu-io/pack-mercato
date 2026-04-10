"use client"
import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Page, PageBody, PageHeader } from '@open-mercato/ui/backend/Page'
import { Button } from '@open-mercato/ui/primitives/button'
import { Input } from '@open-mercato/ui/primitives/input'
import { Label } from '@open-mercato/ui/primitives/label'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'
import { analysisInputSchema } from '../../../data/validators'

const SAMPLE_INPUT = {
  packages: [
    { type: 'EURO_PALLET', width: 120, height: 100, depth: 140, weight: 300, profitPerUnit: 270, quantity: 1 },
    { type: 'HALF_PALLET', width: 80, height: 60, depth: 120, weight: 180, profitPerUnit: 180, quantity: 10 },
    { type: 'WOODEN_CRATE_SM', width: 60, height: 60, depth: 60, weight: 80, profitPerUnit: 100, quantity: 40 },
    { type: 'WOODEN_CRATE_LG', width: 100, height: 80, depth: 100, weight: 160, profitPerUnit: 10, quantity: 40 },
    { type: 'INDUSTRIAL_DRUM', width: 60, height: 90, depth: 60, weight: 200, profitPerUnit: 55, quantity: 35 },
  ],
  containers: [
    { id: 'ISO_40HQ', width: 1200, height: 234, depth: 270, maxWeight: 26500, cost: 3800.0 },
  ],
}

type Step = 'input' | 'confirm' | 'running'

type ParsedInput = ReturnType<typeof analysisInputSchema.safeParse>

export default function NewContainerLoadAnalysisPage() {
  const router = useRouter()
  const [name, setName] = React.useState('')
  const [jsonText, setJsonText] = React.useState(() => JSON.stringify(SAMPLE_INPUT, null, 2))
  const [step, setStep] = React.useState<Step>('input')
  const [parseError, setParseError] = React.useState<string | null>(null)
  const [parsed, setParsed] = React.useState<ParsedInput | null>(null)

  const handleReview = () => {
    setParseError(null)
    if (!name.trim()) {
      setParseError('Please provide an analysis name.')
      return
    }
    let raw: unknown
    try {
      raw = JSON.parse(jsonText)
    } catch (err) {
      setParseError(`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`)
      return
    }
    const result = analysisInputSchema.safeParse(raw)
    if (!result.success) {
      setParseError(
        'Input does not match the expected contract. Issues: '
        + result.error.issues.map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`).join('; '),
      )
      return
    }
    setParsed(result)
    setStep('confirm')
  }

  const handleRun = async () => {
    if (!parsed || !parsed.success) return
    setStep('running')

    const createResponse = await apiCall<{ id: string }>('/api/container_load_optimizer/analyses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), input: parsed.data }),
    })

    if (!createResponse.ok || !createResponse.result?.id) {
      flash(createResponse.error || 'Failed to create analysis', 'error')
      setStep('confirm')
      return
    }

    const id = createResponse.result.id
    const runResponse = await apiCall(
      `/api/container_load_optimizer/analyses/${id}/run`,
      { method: 'POST' },
    )

    if (!runResponse.ok) {
      flash(runResponse.error || 'Optimizer run failed', 'error')
      // Still navigate to detail page so user can see the stored input / error
      router.push(`/backend/analyses/${id}`)
      return
    }

    flash('Analysis completed', 'success')
    router.push(`/backend/analyses/${id}`)
  }

  const packageCount = parsed?.success ? parsed.data.packages.length : 0
  const containerCount = parsed?.success ? parsed.data.containers.length : 0
  const totalUnits = parsed?.success
    ? parsed.data.packages.reduce((sum, p) => sum + p.quantity, 0)
    : 0

  return (
    <Page>
      <PageHeader
        title="New container load analysis"
        description="Paste the optimizer input JSON, give the analysis a name, and submit it for processing."
      />
      <PageBody>
        {step === 'input' && (
          <div className="space-y-4 max-w-4xl">
            <div className="space-y-2">
              <Label htmlFor="analysis-name">Analysis name</Label>
              <Input
                id="analysis-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q2 Shipment plan"
                maxLength={255}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="analysis-input">Input JSON</Label>
              <textarea
                id="analysis-input"
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                spellCheck={false}
                className="w-full h-[420px] rounded-md border bg-background p-3 font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground">
                Expected shape: <code>{'{ packages: [...], containers: [...] }'}</code>
              </p>
            </div>
            {parseError && (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                {parseError}
              </div>
            )}
            <div className="flex gap-2">
              <Button onClick={handleReview}>Review input</Button>
              <Button variant="outline" asChild>
                <Link href="/backend/analyses">Cancel</Link>
              </Button>
            </div>
          </div>
        )}

        {step === 'confirm' && parsed?.success && (
          <div className="space-y-4 max-w-4xl">
            <div className="rounded-md border p-4 space-y-2">
              <div className="text-sm">
                <span className="text-muted-foreground">Name: </span>
                <span className="font-medium">{name}</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {packageCount} package type(s), {totalUnits} unit(s) total, {containerCount} container(s).
              </div>
            </div>
            <div className="space-y-2">
              <Label>Payload preview</Label>
              <textarea
                readOnly
                value={JSON.stringify(parsed.data, null, 2)}
                className="w-full h-[360px] rounded-md border bg-muted/30 p-3 font-mono text-xs"
              />
            </div>
            <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
              Do you really want to run the analysis with the payload above?
            </div>
            <div className="flex gap-2">
              <Button onClick={handleRun}>Run analysis</Button>
              <Button variant="outline" onClick={() => setStep('input')}>
                Back to edit
              </Button>
            </div>
          </div>
        )}

        {step === 'running' && (
          <div className="flex flex-col items-center justify-center min-h-[360px] gap-3 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-muted border-t-primary" />
            <div className="text-sm">Sending payload to the optimizer service…</div>
            <div className="text-xs text-muted-foreground">This may take a few seconds.</div>
          </div>
        )}
      </PageBody>
    </Page>
  )
}
