import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DocumentDownload, DocumentUpload, TickCircle } from 'iconsax-react'
import PageHeader from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useApiQuery } from '@/hooks/useApiQuery'
import { extractErrorMessage } from '@/services/apiClient'
import { useAppSelector } from '@/store'
import { downloadCsv } from '@/utils/csv'
import { IMPORT_COLUMNS, IMPORT_MAX_BYTES, REQUIRED_IMPORT_COLUMNS, importCodeKey, importTemplate, type ImportReport } from './productImport'
import { productsService } from './productsService'

type Stage = 'idle' | 'checking' | 'importing'

function ReportSummary({ report }: { report: ImportReport }) {
  const { t } = useTranslation('products')
  const counts = { rows: report.rows, products: report.products, variants: report.variants }
  if (report.imported) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
        <TickCircle size={18} color="currentColor" />
        {t('import.imported', counts)}
      </p>
    )
  }
  if (report.errors.length === 0) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm font-medium text-success">
        <TickCircle size={18} color="currentColor" />
        {t('import.ready', counts)}
      </p>
    )
  }
  return (
    <p role="alert" className="text-sm font-medium text-danger">
      {t('import.hasErrors', { count: report.errors.length })}
    </p>
  )
}

function ErrorTable({ report }: { report: ImportReport }) {
  const { t } = useTranslation('products')
  return (
    <Table aria-label={t('import.errorsLabel')}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-20">{t('import.columns.row')}</TableHead>
          <TableHead className="w-44">{t('import.columns.column')}</TableHead>
          <TableHead>{t('import.columns.problem')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {report.errors.map((error, index) => (
          <TableRow key={`${error.row}-${error.column ?? ''}-${error.code}-${index}`} className="align-top">
            <TableCell>{error.row === 0 ? t('import.file') : error.row}</TableCell>
            <TableCell className="font-mono text-xs">{error.column ?? ''}</TableCell>
            <TableCell>
              <p className="text-sm text-ink">{t(importCodeKey(error.code))}</p>
              <p className="text-xs text-stone">{error.message}</p>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default function ProductImportPage() {
  const { t } = useTranslation('products')
  const fileId = useId()
  const vendorFieldId = useId()
  const role = useAppSelector((state) => state.auth.user?.role)
  const chooseVendor = role !== 'VENDOR'
  const vendors = useApiQuery(['vendors', chooseVendor], async () => (chooseVendor ? productsService.vendors() : []))
  const [file, setFile] = useState<File | null>(null)
  const [vendorId, setVendorId] = useState('')
  const [report, setReport] = useState<ImportReport | null>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [problem, setProblem] = useState<string | null>(null)

  const needsVendor = chooseVendor && vendorId === ''
  const checkedClean = report !== null && report.dryRun && report.errors.length === 0

  const reset = () => {
    setReport(null)
    setProblem(null)
  }

  const chooseFile = (chosen: File | null) => {
    reset()
    if (chosen !== null && chosen.size > IMPORT_MAX_BYTES) {
      setFile(null)
      setProblem(t('import.tooLarge'))
      return
    }
    setFile(chosen)
  }

  const run = async (dryRun: boolean) => {
    if (file === null) return
    if (needsVendor) {
      setProblem(t('import.vendorRequired'))
      return
    }
    setStage(dryRun ? 'checking' : 'importing')
    setProblem(null)
    try {
      const result = await productsService.importCsv(file, { dryRun, vendorId: chooseVendor ? vendorId : null })
      setReport(result)
      if (result.imported) toast.success(t('import.imported', { rows: result.rows, products: result.products, variants: result.variants }))
    } catch (error) {
      setReport(null)
      setProblem(extractErrorMessage(error, t('import.failed')))
    } finally {
      setStage('idle')
    }
  }

  return (
    <div>
      <PageHeader
        title={t('import.title')}
        description={t('import.subtitle')}
        actions={
          <Button variant="outline" onClick={() => downloadCsv('zoobazar-products-template.csv', importTemplate())}>
            <DocumentDownload size={16} color="currentColor" />
            {t('import.template')}
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('import.fileTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={fileId}>{t('import.file')}</Label>
                <Input
                  id={fileId}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
                />
                <p className="text-xs text-stone">{t('import.fileHint')}</p>
              </div>
              {chooseVendor && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={vendorFieldId}>
                    {t('form.vendor')}
                    <span className="ml-0.5 text-danger">*</span>
                  </Label>
                  <Select
                    id={vendorFieldId}
                    value={vendorId}
                    onChange={(event) => {
                      setVendorId(event.target.value)
                      reset()
                    }}
                  >
                    <option value="">{t('form.selectVendor')}</option>
                    {(vendors.data ?? []).map((vendor) => (
                      <option key={vendor.id} value={vendor.id}>
                        {vendor.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              {problem !== null && (
                <p role="alert" className="text-sm text-danger">
                  {problem}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={file === null || stage !== 'idle'} onClick={() => void run(true)}>
                  <DocumentUpload size={16} color="currentColor" />
                  {stage === 'checking' ? t('import.checking') : t('import.check')}
                </Button>
                <Button disabled={!checkedClean || stage !== 'idle'} onClick={() => void run(false)}>
                  {stage === 'importing' ? t('import.importing') : t('import.run')}
                </Button>
                {report?.imported === true && (
                  <Button variant="link" asChild>
                    <Link to="/products">{t('import.backToProducts')}</Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {report !== null && (
            <Card>
              <CardHeader>
                <CardTitle>{t('import.reportTitle')}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <ReportSummary report={report} />
                {report.errors.length > 0 && <ErrorTable report={report} />}
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle>{t('import.formatTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm text-graphite">
            <p>{t('import.formatRows')}</p>
            <p>{t('import.formatAllOrNothing')}</p>
            <ul className="flex flex-col gap-1">
              {IMPORT_COLUMNS.map((column) => (
                <li key={column} className="flex gap-2">
                  <code className="shrink-0 font-mono text-xs text-ink">{column}</code>
                  <span className="text-xs text-stone">
                    {t(`import.columnHelp.${column}`)}
                    {(REQUIRED_IMPORT_COLUMNS as readonly string[]).includes(column) && ` · ${t('import.required')}`}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
