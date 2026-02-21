'use client'
import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { toast } from 'sonner'
import { graphApi, docsApi, type GraphData, type Document } from '@/lib/api'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Network, FileText, AlertCircle, ZoomIn, ZoomOut } from 'lucide-react'
import * as d3 from 'd3'

interface NodeDatum extends d3.SimulationNodeDatum { id: string; label: string; type: string }
interface LinkDatum extends d3.SimulationLinkDatum<NodeDatum> { relation: string; source: NodeDatum; target: NodeDatum }

function GraphCanvas({ data }: { data: GraphData }) {
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!svgRef.current || !data.nodes.length) return
    const el = svgRef.current
    const { width, height } = el.getBoundingClientRect()
    d3.select(el).selectAll('*').remove()

    const svg = d3.select(el)
    const g = svg.append('g')

    svg.call(
      d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.3, 3])
        .on('zoom', (e) => g.attr('transform', e.transform))
    )

    const nodes: NodeDatum[] = data.nodes.map(n => ({ id: n.id, label: n.label, type: n.node_type || 'concept' }))
    const nodeMap = new Map(nodes.map(n => [n.id, n]))
    const links: LinkDatum[] = data.edges
      .map(e => ({ source: nodeMap.get(e.source)!, target: nodeMap.get(e.target)!, relation: e.relation || '' }))
      .filter(l => l.source && l.target) as LinkDatum[]

    const sim = d3.forceSimulation<NodeDatum>(nodes)
      .force('link', d3.forceLink<NodeDatum, LinkDatum>(links).id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(40))

    // Links
    const link = g.append('g').selectAll('line').data(links).join('line')
      .attr('stroke', 'rgba(255,255,255,0.08)').attr('stroke-width', 1)
    const linkLabel = g.append('g').selectAll('text').data(links).join('text')
      .text(d => d.relation).attr('text-anchor', 'middle').attr('font-size', 9)
      .attr('fill', 'rgba(255,255,255,0.3)').attr('font-family', 'monospace')

    // Nodes
    const node = g.append('g').selectAll<SVGGElement, NodeDatum>('g').data(nodes).join('g')
      .call(d3.drag<SVGGElement, NodeDatum>()
        .on('start', (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y })
        .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y })
        .on('end', (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null })
      )
    node.append('circle').attr('r', 20).attr('fill', 'rgba(0,255,65,0.1)').attr('stroke', 'rgba(0,255,65,0.3)').attr('stroke-width', 1)
    node.append('text').text(d => d.label).attr('text-anchor', 'middle').attr('dy', 4)
      .attr('font-size', 10).attr('fill', '#e5e5e5').attr('font-family', 'Inter, sans-serif')

    sim.on('tick', () => {
      link.attr('x1', d => d.source.x!).attr('y1', d => d.source.y!)
          .attr('x2', d => d.target.x!).attr('y2', d => d.target.y!)
      linkLabel.attr('x', d => ((d.source.x! + d.target.x!) / 2)).attr('y', d => ((d.source.y! + d.target.y!) / 2))
      node.attr('transform', d => `translate(${d.x},${d.y})`)
    })
    return () => { sim.stop() }
  }, [data])

  return <svg ref={svgRef} className="w-full h-full" />
}

function GraphPageInner() {
  const searchParams = useSearchParams()
  const [docs, setDocs] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState<string>('')
  const [graphData, setGraphData] = useState<GraphData | null>(null)
  const [loading, setLoading] = useState(false)
  const [docsLoading, setDocsLoading] = useState(true)

  useEffect(() => {
    docsApi.list()
      .then(d => { const ready = d.filter(doc => doc.status === 'ready'); setDocs(ready); setDocsLoading(false) })
      .catch(() => setDocsLoading(false))
  }, [])

  async function loadGraph(docId: string) {
    if (!docId) return
    setLoading(true)
    try {
      const data = await graphApi.get(docId)
      setGraphData(data)
    } catch (err: any) {
      toast.error(err.message || 'Graf yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  function handleDocChange(id: string) {
    setSelectedDoc(id)
    loadGraph(id)
  }

  return (
    <div className="h-full flex flex-col">
      <div className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-neon" />
          <span className="font-semibold text-sm">Bilgi Grafı</span>
        </div>
        <div className="w-56">
          <Select value={selectedDoc} onValueChange={handleDocChange} disabled={docsLoading}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder={docsLoading ? 'Yükleniyor...' : 'Belge seç'} />
            </SelectTrigger>
            <SelectContent>
              {docs.map(d => (
                <SelectItem key={d.id} value={d.id}>
                  <span className="flex items-center gap-2">
                    <FileText className="h-3 w-3" /> {d.filename}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Canvas */}
        <div className="flex-1 relative bg-background/50">
          {!selectedDoc && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-neon/10 border border-neon/20 flex items-center justify-center">
                <Network className="h-7 w-7 text-neon" />
              </div>
              <p className="text-sm font-medium">Bilgi Grafını Keşfet</p>
              <p className="text-xs text-muted-foreground">Yukarıdan bir belge seç</p>
            </div>
          )}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60">
              <div className="flex flex-col items-center gap-2">
                <Network className="h-8 w-8 text-neon animate-pulse" />
                <p className="text-xs text-muted-foreground">Graf oluşturuluyor...</p>
              </div>
            </div>
          )}
          {graphData && !loading && <GraphCanvas data={graphData} />}
        </div>

        {/* Sidebar */}
        {graphData && (
          <div className="w-56 border-l border-border flex flex-col flex-shrink-0">
            <div className="p-3 border-b border-border">
              <p className="text-xs font-semibold text-muted-foreground">Kavramlar</p>
              <div className="flex gap-2 mt-1.5">
                <div className="text-xs"><span className="font-bold text-neon">{graphData.nodes.length}</span> <span className="text-muted-foreground">node</span></div>
                <div className="text-xs"><span className="font-bold text-neon">{graphData.edges.length}</span> <span className="text-muted-foreground">bağlantı</span></div>
              </div>
            </div>
            <ScrollArea className="flex-1 p-2">
              <div className="space-y-1">
                {graphData.nodes.map(n => (
                  <div key={n.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-secondary transition-colors">
                    <div className="h-1.5 w-1.5 rounded-full bg-neon/60 flex-shrink-0" />
                    <span className="text-xs truncate">{n.label}</span>
                    {n.node_type && (
                      <Badge variant="outline" className="text-[9px] px-1 py-0 ml-auto flex-shrink-0">{n.node_type}</Badge>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  )
}

export default function GraphPage() {
  return <Suspense><GraphPageInner /></Suspense>
}
