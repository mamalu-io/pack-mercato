"use client"
import { useQuery } from '@tanstack/react-query'
import { Page, PageBody, PageHeader } from '@open-mercato/ui/backend/Page'
import { apiCall } from '@open-mercato/ui/backend/utils/apiCall'

type Dimensions = {
  width: number | null
  height: number | null
  depth: number | null
  unit: string | null
}

type ProductVariant = {
  id: string
  name: string | null
  sku: string | null
  barcode: string | null
  is_default: boolean
  isDefault: boolean
  is_active: boolean
  isActive: boolean
  optionValues: Record<string, string> | null
  option_values: Record<string, string> | null
  metadata: Record<string, unknown> | null
  weight_value: number | null
  weightValue: number | null
  weight_unit: string | null
  weightUnit: string | null
  dimensions: Dimensions | null
}

type Product = {
  id: string
  title: string
  sku: string | null
  isActive: boolean
  productType: string
}

function MetadataSection({ metadata }: { metadata: Record<string, unknown> }) {
  const entries = Object.entries(metadata)
  if (entries.length === 0) return null
  return (
    <div className="mt-2">
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Metadata</p>
      <div className="flex flex-wrap gap-1">
        {entries.map(([key, val]) => (
          <span key={key} className="text-xs bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
            <span className="text-gray-500">{key}:</span> {JSON.stringify(val)}
          </span>
        ))}
      </div>
    </div>
  )
}

function VariantCard({ variant }: { variant: ProductVariant }) {
  const name = variant.name
  const sku = variant.sku
  const barcode = variant.barcode
  const isDefault = variant.isDefault ?? variant.is_default
  const isActive = variant.isActive ?? variant.is_active
  const optionValues = variant.optionValues ?? variant.option_values
  const metadata = variant.metadata
  const weightValue = variant.weightValue ?? variant.weight_value
  const weightUnit = variant.weightUnit ?? variant.weight_unit
  const dimensions = variant.dimensions

  const hasOptionValues = optionValues && Object.keys(optionValues).length > 0
  const hasMetadata = metadata && Object.keys(metadata).length > 0
  const hasDimensions =
    dimensions &&
    (dimensions.width != null || dimensions.height != null || dimensions.depth != null)

  return (
    <div className="border border-gray-100 rounded-md bg-white p-3">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <span className="font-medium text-sm">{name ?? '—'}</span>
        {isDefault && (
          <span className="text-xs bg-blue-100 text-blue-700 rounded px-1.5 py-0.5 leading-none">Default</span>
        )}
        {!isActive && (
          <span className="text-xs bg-gray-100 text-gray-500 rounded px-1.5 py-0.5 leading-none">Inactive</span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-600">
        {sku && (
          <>
            <dt className="font-medium text-gray-400">SKU</dt>
            <dd>{sku}</dd>
          </>
        )}
        {barcode && (
          <>
            <dt className="font-medium text-gray-400">Barcode</dt>
            <dd>{barcode}</dd>
          </>
        )}
        {weightValue != null && (
          <>
            <dt className="font-medium text-gray-400">Weight</dt>
            <dd>{weightValue} {weightUnit}</dd>
          </>
        )}
        {hasDimensions && (
          <>
            <dt className="font-medium text-gray-400">Dimensions</dt>
            <dd>
              {dimensions!.width} × {dimensions!.height} × {dimensions!.depth}{' '}
              {dimensions!.unit}
            </dd>
          </>
        )}
      </dl>

      {hasOptionValues && (
        <div className="mt-2 flex flex-wrap gap-1">
          {Object.entries(optionValues!).map(([key, val]) => (
            <span key={key} className="text-xs bg-gray-100 border border-gray-200 rounded px-2 py-0.5">
              <span className="text-gray-400">{key}:</span> {val}
            </span>
          ))}
        </div>
      )}

      {hasMetadata && <MetadataSection metadata={metadata!} />}
    </div>
  )
}

function ProductSection({ product }: { product: Product }) {
  const { data, isLoading } = useQuery({
    queryKey: ['clo', 'variants', product.id],
    queryFn: () =>
      apiCall<{ items: ProductVariant[] }>(
        `/api/catalog/variants?productId=${encodeURIComponent(product.id)}&page=1&pageSize=100`,
      ),
  })

  const variants = data?.result?.items ?? []

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border-b border-gray-200">
        <span className="font-semibold text-sm">{product.title}</span>
        {product.sku && <span className="text-xs text-gray-400">({product.sku})</span>}
        <span className="text-xs text-gray-400 ml-auto capitalize">{product.productType}</span>
        {!product.isActive && (
          <span className="text-xs bg-gray-100 text-gray-500 rounded px-1.5 py-0.5">Inactive</span>
        )}
      </div>
      <div className="p-4">
        {isLoading ? (
          <p className="text-sm text-gray-400">Loading variants...</p>
        ) : variants.length === 0 ? (
          <p className="text-sm text-gray-400">No variants</p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {variants.map((v) => (
              <VariantCard key={v.id} variant={v} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function NewContainerLoadAnalysisPage() {
  const { data: productsData, isLoading, isError } = useQuery({
    queryKey: ['clo', 'products'],
    queryFn: () => apiCall<{ items: Product[]; total: number }>('/api/catalog/products?pageSize=100'),
  })

  const products: Product[] = productsData?.result?.items ?? []

  return (
    <Page>
      <PageHeader title="New container load analysis" />
      <PageBody>
        {isLoading && (
          <div className="flex items-center justify-center py-20 text-sm text-gray-400">
            Loading products...
          </div>
        )}
        {isError && (
          <div className="flex items-center justify-center py-20 text-sm text-red-500">
            Failed to load products. Please refresh.
          </div>
        )}
        {!isLoading && !isError && products.length === 0 && (
          <div className="flex items-center justify-center py-20 text-sm text-gray-400">
            No products found.
          </div>
        )}
        {!isLoading && !isError && products.length > 0 && (
          <div className="flex flex-col gap-4">
            {products.map((product) => (
              <ProductSection key={product.id} product={product} />
            ))}
          </div>
        )}
      </PageBody>
    </Page>
  )
}
