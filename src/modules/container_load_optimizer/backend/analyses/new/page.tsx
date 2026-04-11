"use client"
import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Page, PageBody, PageHeader } from '@open-mercato/ui/backend/Page'
import { Input } from '@open-mercato/ui/primitives/input'
import { Label } from '@open-mercato/ui/primitives/label'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'
import { LoadingMessage, ErrorMessage } from '@open-mercato/ui/backend/detail'
import { EmptyState } from '@open-mercato/ui/backend/EmptyState'
import { ProductImageCell } from '@open-mercato/core/modules/catalog/components/products/ProductImageCell'
import { ChevronDown, ChevronUp } from 'lucide-react'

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
}

type AnalysisState = Record<string, VariantConfig>

function getSupplierName(v: ProductVariant): string | null {
  const val = v.metadata?.['clo-supplier-name']
  return typeof val === 'string' ? val : null
}

const CLO_INBOUND_PAYLOAD_DIMENSIONS: Record<string, { width: number; height: number; depth: number }> = {
  EURO_PALLET:     { width: 800,  height: 144, depth: 1200 },
  HALF_PALLET:     { width: 600,  height: 144, depth: 800  },
  WOODEN_CRATE_SM: { width: 600,  height: 400, depth: 800  },
  WOODEN_CRATE_LG: { width: 1200, height: 800, depth: 1000 },
  INDUSTRIAL_DRUM: { width: 610,  height: 880, depth: 610  },
}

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
  onQuantityChange: (variantId: string, quantity: number) => void
}) {
  const missingFields = validateVariant(variant)
  const isInvalid = missingFields.length > 0
  const hasOptionValues = variant.option_values && Object.keys(variant.option_values).length > 0
  const hasDimensions =
    variant.dimensions &&
    (variant.dimensions.width != null || variant.dimensions.height != null || variant.dimensions.depth != null)

  const itemsQuantityRaw = variant.metadata?.['clo-items-quantity']
  const itemsQuantity = itemsQuantityRaw != null ? Number(itemsQuantityRaw) : null
  const totalItems = quantity > 0 && itemsQuantity != null && !isNaN(itemsQuantity)
    ? quantity * itemsQuantity
    : null

  return (
    <div className={`flex border rounded-md ${isInvalid ? 'border-red-200 bg-red-50/60' : 'border-gray-100 bg-white'}`}>
      {/* Left column — variant info */}
      <div className="w-1/2 p-3 border-r border-gray-100 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1.5">
          <span className="font-medium text-sm">{variant.name ?? '—'}</span>
          {variant.is_default && (
            <span className="text-xs bg-blue-100 text-blue-700 rounded px-1.5 py-0.5 leading-none">Default</span>
          )}
          {!variant.is_active && (
            <span className="text-xs bg-gray-100 text-gray-500 rounded px-1.5 py-0.5 leading-none">Inactive</span>
          )}
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-gray-600">
          {variant.sku && (
            <>
              <dt className="font-medium text-gray-400">SKU</dt>
              <dd>{variant.sku}</dd>
            </>
          )}
          {variant.barcode && (
            <>
              <dt className="font-medium text-gray-400">Barcode</dt>
              <dd>{variant.barcode}</dd>
            </>
          )}
          {variant.weight_value != null && (
            <>
              <dt className="font-medium text-gray-400">Weight</dt>
              <dd>{variant.weight_value} {variant.weight_unit}</dd>
            </>
          )}
          {hasDimensions && (
            <>
              <dt className="font-medium text-gray-400">Dimensions</dt>
              <dd>
                {variant.dimensions!.width} × {variant.dimensions!.height} × {variant.dimensions!.depth}{' '}
                {variant.dimensions!.unit}
              </dd>
            </>
          )}
        </dl>

        {hasOptionValues && (
          <div className="mt-1.5">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Option values</p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(variant.option_values!).map(([key, val]) => (
                <span key={key} className="text-xs bg-gray-100 border border-gray-200 rounded px-2 py-0.5">
                  <span className="text-gray-400">{key}:</span> {String(val)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Required metadata fields */}
        <div className="mt-2">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Metadata</p>
          <div className="flex flex-wrap gap-1">
            {REQUIRED_METADATA_KEYS.map((key) => {
              const val = variant.metadata?.[key]
              const isMissing = val == null || val === ''
              return (
                <span
                  key={key}
                  className={`text-xs rounded px-2 py-0.5 border ${
                    isMissing
                      ? 'bg-red-100 border-red-200 text-red-600'
                      : 'bg-amber-50 border-amber-200 text-gray-700'
                  }`}
                >
                  <span className="text-gray-400">{key}:</span>{' '}
                  {isMissing ? <span className="italic">missing</span> : String(val)}
                </span>
              )
            })}
          </div>
        </div>

        {/* CLO inbound payload type dimensions */}
        {(() => {
          const payloadType = variant.metadata?.['clo-inbound-payload-type']
          if (typeof payloadType !== 'string') return null
          const dims = CLO_INBOUND_PAYLOAD_DIMENSIONS[payloadType]
          return (
            <div className="mt-2">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">CLO inbound payload type</p>
              {dims ? (
                <p className="text-xs text-gray-600">
                  {dims.width} mm × {dims.height} mm × {dims.depth} mm
                  <span className="text-gray-400 ml-1">(W × H × D)</span>
                </p>
              ) : (
                <p className="text-xs text-gray-400 italic">Unknown type: {payloadType}</p>
              )}
            </div>
          )
        })()}
      </div>

      {/* Right column — quantity configuration */}
      <div className="w-1/2 p-3 flex flex-col gap-2">
        <Label htmlFor={`qty-${variant.id}`} className="text-xs text-gray-500">
          Quantity
        </Label>
        <div className="flex items-center gap-3">
          <Input
            id={`qty-${variant.id}`}
            type="number"
            min={0}
            max={100}
            value={quantity}
            disabled={isInvalid}
            onChange={(e) => {
              const raw = parseInt(e.target.value, 10)
              const clamped = isNaN(raw) ? 0 : Math.min(100, Math.max(0, raw))
              onQuantityChange(variant.id, clamped)
            }}
            className="h-8 text-sm w-24"
          />
          {totalItems !== null && (
            <span className="text-xs text-gray-500">
              {quantity} × {itemsQuantity} = <span className="font-semibold text-gray-700">{totalItems} items</span>
            </span>
          )}
        </div>
        {isInvalid && (
          <p className="text-xs text-red-500">Fix missing metadata to enable quantity.</p>
        )}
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
  onVariantChange: (variantId: string, quantity: number) => void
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

  if (!isLoading && variants.length === 0) return null

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setIsExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200 text-left hover:bg-gray-100 transition-colors"
      >
        <ProductImageCell
          mediaId={product.default_media_id}
          mediaUrl={product.default_media_url}
          title={product.title}
          cropType="contain"
        />
        <span className="font-semibold text-sm">{product.title}</span>
        {product.sku && <span className="text-xs text-gray-400">({product.sku})</span>}
        <span className="text-xs text-gray-400 ml-auto capitalize">{product.product_type}</span>
        {!product.is_active && (
          <span className="text-xs bg-gray-100 text-gray-500 rounded px-1.5 py-0.5">Inactive</span>
        )}
        {isExpanded ? (
          <ChevronUp className="size-4 text-gray-400 shrink-0" />
        ) : (
          <ChevronDown className="size-4 text-gray-400 shrink-0" />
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

export default function NewContainerLoadAnalysisPage() {
  const [analysisName, setAnalysisName] = React.useState('')
  const [selectedSupplier, setSelectedSupplier] = React.useState<string>('')
  const [analysisState, setAnalysisState] = React.useState<AnalysisState>({})

  const { data: productsData, isLoading, isError } = useQuery({
    queryKey: ['clo', 'products'],
    queryFn: () => apiCall<{ items: Product[]; total: number }>('/api/catalog/products?pageSize=100'),
  })

  // Fetch all variants to extract unique clo-supplier-name values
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

  function handleVariantChange(variantId: string, quantity: number) {
    setAnalysisState((prev) => {
      if (quantity === 0) {
        const next = { ...prev }
        delete next[variantId]
        return next
      }
      return { ...prev, [variantId]: { quantity } }
    })
  }

  return (
    <Page>
      <PageHeader title="New container load analysis" />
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
