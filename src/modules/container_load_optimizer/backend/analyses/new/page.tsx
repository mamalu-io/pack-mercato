"use client"
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Page, PageBody, PageHeader } from '@open-mercato/ui/backend/Page'
import { Input } from '@open-mercato/ui/primitives/input'
import { Label } from '@open-mercato/ui/primitives/label'
import { Button } from '@open-mercato/ui/primitives/button'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'
import { LoadingMessage, ErrorMessage } from '@open-mercato/ui/backend/detail'
import { EmptyState } from '@open-mercato/ui/backend/EmptyState'
import { flash } from '@open-mercato/ui/backend/FlashMessages'
import { ProductImageCell } from '@open-mercato/core/modules/catalog/components/products/ProductImageCell'
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react'

type Dimensions = {
  width: number | null
  height: number | null
  depth: number | null
  unit: string | null
}

type ProductVariant = {
  id: string
  product_id: string
  name: string | null
  sku: string | null
  barcode: string | null
  is_default: boolean
  is_active: boolean
  option_values: Record<string, string> | null
  metadata: Record<string, unknown> | null
  weight_value: number | null
  weight_unit: string | null
  dimensions: Dimensions | null
}

type Product = {
  id: string
  title: string
  sku: string | null
  is_active: boolean
  product_type: string
  default_media_id?: string | null
  default_media_url?: string | null
}

type VariantConfig = {
  quantity: number
  variant: ProductVariant
}

type AnalysisState = Record<string, VariantConfig>

function getSupplierName(v: ProductVariant): string | null {
  const val = v.metadata?.['clo-supplier-name']
  return typeof val === 'string' ? val : null
}

const CLO_INBOUND_PAYLOAD_DIMENSIONS: Record<string, { width: number; height: number; depth: number }> = {
  EURO_PALLET:     { width: 120, height: 100, depth: 140 },
  HALF_PALLET:     { width: 80,  height: 60,  depth: 120 },
  WOODEN_CRATE_SM: { width: 60,  height: 60,  depth: 60  },
  WOODEN_CRATE_LG: { width: 100, height: 80,  depth: 100 },
  INDUSTRIAL_DRUM: { width: 60,  height: 90,  depth: 60  },
}

const HARDCODED_CONTAINERS = [
  {
    type: 'ISO_20ST',
    width: 589,
    height: 239,
    depth: 235,
    maxWeight: 28200,
    cost: 2200.0,
  },
  {
    type: 'ISO_40ST',
    width: 1203,
    height: 239,
    depth: 235,
    maxWeight: 26680,
    cost: 3200.0,
  },
  {
    type: 'ISO_40HQ',
    width: 1200,
    height: 270,
    depth: 234,
    maxWeight: 26500,
    cost: 3800.0,
  },
  {
    type: 'ISO_45HQ',
    width: 1351,
    height: 270,
    depth: 235,
    maxWeight: 27700,
    cost: 4200.0,
  },
]

const REQUIRED_METADATA_KEYS = [
  'clo-supplier-name',
  'clo-items-quantity',
  'clo-expected-margin',
  'clo-inbound-box-weight',
  'clo-inbound-payload-type',
] as const

function validateVariant(variant: ProductVariant): string[] {
  const missing: string[] = []
  for (const key of REQUIRED_METADATA_KEYS) {
    const val = variant.metadata?.[key]
    if (val == null || val === '') missing.push(key)
  }
  return missing
}

function VariantRow({
  variant,
  quantity,
  onQuantityChange,
}: {
  variant: ProductVariant
  quantity: number
  onQuantityChange: (variantId: string, quantity: number, variant: ProductVariant) => void
}) {
  const [inputValue, setInputValue] = React.useState(String(quantity))

  React.useEffect(() => {
    setInputValue(String(quantity))
  }, [quantity])

  const isInvalid = validateVariant(variant).length > 0
  const isSelected = quantity > 0

  const payloadType = variant.metadata?.['clo-inbound-payload-type']
  const itemsPerBox = variant.metadata?.['clo-items-quantity']
  const supplierName = getSupplierName(variant)
  const marginRaw = variant.metadata?.['clo-expected-margin']

  return (
    <div
      className={`flex border rounded-md transition-colors ${
        isInvalid
          ? 'border-red-200 bg-red-50/60'
          : isSelected
          ? 'border-blue-400 bg-blue-50/20'
          : 'border-gray-200 bg-white'
      }`}
    >
      {/* Left column — variant info */}
      <div className="flex-1 p-3 border-r border-gray-100 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="font-medium text-sm">{variant.name ?? '—'}</span>
          {!variant.is_active && (
            <span className="text-xs bg-gray-100 text-gray-500 rounded px-1.5 py-0.5 leading-none">Inactive</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 mb-2">
          {variant.sku && <span>SKU: {variant.sku}</span>}
          {variant.weight_value != null && (
            <span>Waga jednostkowa: {variant.weight_value} {variant.weight_unit}</span>
          )}
        </div>

        <div className="flex flex-wrap gap-1 mb-2">
          {payloadType != null && payloadType !== '' && (
            <span className="text-xs bg-gray-100 border border-gray-200 rounded px-2 py-0.5">
              <span className="text-gray-400">Typ boxu:</span> {String(payloadType)}
            </span>
          )}
          {itemsPerBox != null && itemsPerBox !== '' && (
            <span className="text-xs bg-gray-100 border border-gray-200 rounded px-2 py-0.5">
              <span className="text-gray-400">Szt w box:</span> {String(itemsPerBox)} szt.
            </span>
          )}
          {supplierName && (
            <span className="text-xs bg-gray-100 border border-gray-200 rounded px-2 py-0.5">
              <span className="text-gray-400">Dostawca:</span> {supplierName}
            </span>
          )}
        </div>

          {marginRaw != null && marginRaw !== '' && (
            <span className="text-xs bg-gray-100 border border-gray-200 rounded px-2 py-0.5">
              <span className="text-gray-400">Marża:</span> {String(marginRaw)}%
            </span>
          )}

        {isInvalid && (
          <p className="text-xs text-red-500 mt-1">Brakujące pola metadanych — edytuj wariant.</p>
        )}
      </div>

      {/* Right column — quantity */}
      <div className="w-44 p-3 flex flex-col justify-center gap-2 shrink-0">
        <Label htmlFor={`qty-${variant.id}`} className="text-xs text-gray-500">
          Zamów ten produkt:
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id={`qty-${variant.id}`}
            type="number"
            min={0}
            max={100}
            value={inputValue}
            disabled={isInvalid}
            onChange={(e) => {
              setInputValue(e.target.value)
              const raw = parseInt(e.target.value, 10)
              if (!isNaN(raw)) {
                onQuantityChange(variant.id, Math.min(100, Math.max(0, raw)), variant)
              }
            }}
            onBlur={() => {
              const raw = parseInt(inputValue, 10)
              const clamped = isNaN(raw) ? 0 : Math.min(100, Math.max(0, raw))
              onQuantityChange(variant.id, clamped, variant)
            }}
            onFocus={(e) => e.target.select()}
            className="h-8 text-sm w-20"
          />
          <span className="text-xs text-gray-500">jednostek</span>
        </div>
      </div>
    </div>
  )
}

function ProductSection({
  product,
  supplierFilter,
  state,
  onVariantChange,
}: {
  product: Product
  supplierFilter: string | null
  state: AnalysisState
  onVariantChange: (variantId: string, quantity: number, variant: ProductVariant) => void
}) {
  const [isExpanded, setIsExpanded] = React.useState(true)

  const { data, isLoading } = useQuery({
    queryKey: ['clo', 'variants', product.id],
    queryFn: () =>
      apiCall<{ items: ProductVariant[] }>(
        `/api/catalog/variants?productId=${encodeURIComponent(product.id)}&page=1&pageSize=100`,
      ),
  })

  const allVariants = data?.result?.items ?? []
  const variants = supplierFilter
    ? allVariants.filter((v) => getSupplierName(v) === supplierFilter)
    : allVariants

  const totalOrdered = variants.reduce((sum, v) => {
    const qty = state[v.id]?.quantity ?? 0
    const itemsPerBox = Number(v.metadata?.['clo-items-quantity'] ?? 0)
    return sum + qty * itemsPerBox
  }, 0)
  const activeVariantCount = variants.filter((v) => (state[v.id]?.quantity ?? 0) > 0).length

  if (!isLoading && variants.length === 0) return null

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setIsExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 border-b border-gray-200 text-left transition-colors"
        style={{ backgroundColor: totalOrdered > 0 ? '#e5f9ff' : undefined }}
      >
        <ProductImageCell
          mediaId={product.default_media_id}
          mediaUrl={product.default_media_url}
          title={product.title}
          cropType="contain"
        />
        <span className="font-semibold text-sm">{product.title}</span>
        {product.sku && <span className="text-xs text-gray-400">({product.sku})</span>}
        {!product.is_active && (
          <span className="text-xs bg-gray-100 text-gray-500 rounded px-1.5 py-0.5">Inactive</span>
        )}
        {totalOrdered > 0 && (
          <span className="ml-auto text-xs font-medium text-blue-600">
            Zam: {totalOrdered} jednostek w {activeVariantCount} {activeVariantCount === 1 ? 'wariancie' : 'wariantach'}
          </span>
        )}
        {isExpanded ? (
          <ChevronUp className={`size-4 shrink-0 ${totalOrdered > 0 ? 'text-gray-400' : 'text-gray-400 ml-auto'}`} />
        ) : (
          <ChevronDown className={`size-4 shrink-0 ${totalOrdered > 0 ? 'text-gray-400' : 'text-gray-400 ml-auto'}`} />
        )}
      </button>
      {isExpanded && (
        <div className="p-4">
          {isLoading ? (
            <p className="text-sm text-gray-400">Loading variants...</p>
          ) : (
            <div className="flex flex-col gap-2">
              {variants.map((v) => (
                <VariantRow
                  key={v.id}
                  variant={v}
                  quantity={state[v.id]?.quantity ?? 0}
                  onQuantityChange={onVariantChange}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

type SelectedContainer = {
  key: string
  containerType: string
}

export default function NewContainerLoadAnalysisPage() {
  const router = useRouter()
  const [analysisName, setAnalysisName] = React.useState('')
  const [selectedSupplier, setSelectedSupplier] = React.useState<string>('')
  const [analysisState, setAnalysisState] = React.useState<AnalysisState>({})
  const [selectedContainers, setSelectedContainers] = React.useState<SelectedContainer[]>([])
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  function addContainer() {
    setSelectedContainers((prev) => [
      ...prev,
      { key: crypto.randomUUID(), containerType: HARDCODED_CONTAINERS[0].type },
    ])
  }

  function removeContainer(key: string) {
    setSelectedContainers((prev) => prev.filter((c) => c.key !== key))
  }

  function updateContainer(key: string, containerType: string) {
    setSelectedContainers((prev) =>
      prev.map((c) => (c.key === key ? { ...c, containerType } : c)),
    )
  }

  const { data: productsData, isLoading, isError } = useQuery({
    queryKey: ['clo', 'products'],
    queryFn: () => apiCall<{ items: Product[]; total: number }>('/api/catalog/products?pageSize=100'),
  })

  const { data: allVariantsData } = useQuery({
    queryKey: ['clo', 'all-variants-meta'],
    queryFn: () =>
      apiCall<{ items: ProductVariant[] }>('/api/catalog/variants?pageSize=100'),
  })

  const products: Product[] = productsData?.result?.items ?? []

  const supplierOptions = React.useMemo(() => {
    const items = allVariantsData?.result?.items ?? []
    const names = new Set<string>()
    for (const v of items) {
      const s = getSupplierName(v)
      if (s) names.add(s)
    }
    return Array.from(names).sort()
  }, [allVariantsData])

  const supplierFilter = selectedSupplier || null

  function handleVariantChange(variantId: string, quantity: number, variant: ProductVariant) {
    setAnalysisState((prev) => {
      if (quantity === 0) {
        const next = { ...prev }
        delete next[variantId]
        return next
      }
      return { ...prev, [variantId]: { quantity, variant } }
    })
  }

  const activeConfigs = Object.values(analysisState).filter((c) => c.quantity > 0)
  const canSubmit = analysisName.trim().length > 0 && activeConfigs.length > 0 && selectedContainers.length > 0 && !isSubmitting

  async function handleSubmit() {
    if (!canSubmit) return

    const variantPrices = await Promise.all(
      activeConfigs.map(({ variant }) =>
        apiCall<{ items: { unit_price_net: number | null; unit_price_gross: number | null }[] }>(
          `/api/catalog/prices?variantId=${encodeURIComponent(variant.id)}&page=1&pageSize=1`,
        ).then((res) => {
          const first = res.result?.items?.[0]
          return { variantId: variant.id, price: first?.unit_price_net ?? first?.unit_price_gross ?? 0 }
        }),
      ),
    )
    const priceByVariantId = Object.fromEntries(variantPrices.map(({ variantId, price }) => [variantId, price]))

    const packages = activeConfigs.map(({ quantity, variant }) => {
      const type = String(variant.metadata?.['clo-inbound-payload-type'] ?? '')
      const dims = CLO_INBOUND_PAYLOAD_DIMENSIONS[type] ?? { width: 0, height: 0, depth: 0 }
      const weight = Number(variant.metadata?.['clo-inbound-box-weight'] ?? 0)
      const itemsQuantity = Number(variant.metadata?.['clo-items-quantity'] ?? 0)
      const unitPrice = priceByVariantId[variant.id] ?? 0
      const expectedMargin = Number(variant.metadata?.['clo-expected-margin'] ?? 0)
      const profitPerUnit = (itemsQuantity * unitPrice) * 0.01 * expectedMargin
      return {
        type,
        width: dims.width,
        height: dims.height,
        depth: dims.depth,
        weight,
        profitPerUnit,
        quantity,
      }
    })

    setIsSubmitting(true)
    try {
      const createRes = await apiCall<{ id: string }>(
        '/api/container_load_optimizer/analyses',
        {
          method: 'POST',
          body: JSON.stringify({
            name: analysisName.trim(),
            input: { packages, containers: selectedContainers.map((sc) => ({ id: sc.key, ...HARDCODED_CONTAINERS.find((c) => c.type === sc.containerType)! })) },
          }),
        },
      )

      if (!createRes.result?.id) {
        throw new Error('Failed to create analysis')
      }

      const analysisId = createRes.result.id

      await apiCall(
        `/api/container_load_optimizer/analyses/${analysisId}/run`,
        { method: 'POST' },
      )

      router.push(`/backend/analyses/${analysisId}`)
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Failed to run analysis', 'error')
      setIsSubmitting(false)
    }
  }

  const submitButton = (
    <Button onClick={handleSubmit} disabled={!canSubmit}>
      Submit analysis
    </Button>
  )

  if (isSubmitting) {
    return (
      <Page>
        <PageBody>
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <Loader2 className="size-12 text-blue-500 animate-spin" />
            <div className="text-center">
              <p className="text-lg font-semibold text-gray-800">Obliczenia trwają…</p>
              <p className="text-sm text-gray-500 mt-1">Trwa optymalizacja załadunku kontenera. Prosimy czekać.</p>
            </div>
          </div>
        </PageBody>
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader title="New container load analysis" actions={submitButton} />
      <PageBody>
        {/* Filters bar */}
        <div className="flex flex-wrap items-end gap-4 p-4 bg-gray-50 border border-gray-200 rounded-lg mb-6">
          <div className="flex flex-col gap-1.5 min-w-64">
            <Label htmlFor="analysis-name">Analysis name</Label>
            <Input
              id="analysis-name"
              value={analysisName}
              onChange={(e) => setAnalysisName(e.target.value)}
              placeholder="Enter analysis name…"
            />
          </div>

          <div className="flex flex-col gap-1.5 min-w-48">
            <Label htmlFor="supplier-filter">Supplier</Label>
            <select
              id="supplier-filter"
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="">All suppliers</option>
              {supplierOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {activeConfigs.length > 0 && (
            <p className="text-sm text-gray-500 self-end pb-1">
              {activeConfigs.length} variant{activeConfigs.length !== 1 ? 's' : ''} selected
            </p>
          )}

          {/* Containers */}
          <div className="w-full border-t border-gray-200 pt-4 mt-2">
            <div className="flex items-center justify-between mb-3">
              <Label>Containers</Label>
              <Button type="button" variant="outline" size="sm" onClick={addContainer}>
                Dodaj kontener
              </Button>
            </div>
            {selectedContainers.length > 0 && (
              <div className="flex flex-col gap-2">
                {selectedContainers.map((sc) => (
                  <div key={sc.key} className="flex items-center gap-2">
                    <select
                      value={sc.containerType}
                      onChange={(e) => updateContainer(sc.key, e.target.value)}
                      className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring flex-1"
                    >
                      {HARDCODED_CONTAINERS.map((c) => (
                        <option key={c.type} value={c.type}>{c.type}</option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeContainer(sc.key)}
                    >
                      Usuń kontener
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Products list */}
        {isLoading && <LoadingMessage label="Loading products…" className="py-20 justify-center" />}
        {isError && (
          <ErrorMessage
            label="Failed to load products"
            description="Please refresh the page and try again."
          />
        )}
        {!isLoading && !isError && products.length === 0 && (
          <EmptyState title="No products found" description="Add products to the catalog first." />
        )}
        {!isLoading && !isError && products.length > 0 && (
          <div className="flex flex-col gap-4">
            {products.map((product) => (
              <ProductSection
                key={product.id}
                product={product}
                supplierFilter={supplierFilter}
                state={analysisState}
                onVariantChange={handleVariantChange}
              />
            ))}
          </div>
        )}
      </PageBody>
    </Page>
  )
}
