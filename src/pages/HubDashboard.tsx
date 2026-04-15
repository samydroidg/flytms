import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, ScatterChart, Scatter, ZAxis } from 'recharts';
import { Download, MapPin, Warehouse, TrendingUp, AlertTriangle, Target, Search, ArrowUpDown } from 'lucide-react';
import {
  WAREHOUSES,
  mapTownsToWarehouses,
  getWarehouseAnalytics,
  getTop20FarthestTowns,
  getOverlapZones,
  suggestNewWarehouse,
  SHIPMENT_DATA,
  type TownMapping,
  type WarehouseAnalytics,
} from '@/data/warehouseData';

const WAREHOUSE_COLORS: Record<string, string> = {
  Indore: '#3b82f6',
  Jabalpur: '#10b981',
  Rewa: '#f59e0b',
  Chhindwara: '#ef4444',
};

export default function HubDashboard() {
  const [costPerKm, setCostPerKm] = useState(8);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'name' | 'distance' | 'warehouse'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const mappings = useMemo(() => mapTownsToWarehouses(), []);
  const analytics = useMemo(() => getWarehouseAnalytics(mappings), [mappings]);
  const top20Farthest = useMemo(() => getTop20FarthestTowns(mappings), [mappings]);
  const overlapZones = useMemo(() => getOverlapZones(mappings), [mappings]);
  const newWarehouseSuggestion = useMemo(() => suggestNewWarehouse(mappings), [mappings]);

  const filteredMappings = useMemo(() => {
    let result = mappings;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (m) =>
          m.town.name.toLowerCase().includes(q) ||
          m.nearestWarehouse.name.toLowerCase().includes(q) ||
          (m.town.district && m.town.district.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') cmp = a.town.name.localeCompare(b.town.name);
      else if (sortField === 'distance') cmp = a.distanceKm - b.distanceKm;
      else cmp = a.nearestWarehouse.name.localeCompare(b.nearestWarehouse.name);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [mappings, searchQuery, sortField, sortDir]);

  const pieData = analytics.map((a) => ({
    name: a.warehouseName,
    value: a.townCount,
    color: WAREHOUSE_COLORS[a.warehouseName],
  }));

  const avgDistData = analytics.map((a) => ({
    name: a.warehouseName,
    avgDistance: a.avgDistance,
    maxDistance: a.maxDistance,
    fill: WAREHOUSE_COLORS[a.warehouseName],
  }));

  const costData = analytics.map((a) => ({
    name: a.warehouseName,
    totalCost: a.totalCost,
    estimatedTransportCost: Math.round(a.avgDistance * a.townCount * costPerKm),
    fill: WAREHOUSE_COLORS[a.warehouseName],
  }));

  const downloadCSV = () => {
    const headers = ['Town', 'District', 'Latitude', 'Longitude', 'Nearest Warehouse', 'Distance (KM)', '2nd Nearest Warehouse', '2nd Distance (KM)', 'Overlap Zone', 'Est. Transport Cost (₹)'];
    const rows = mappings.map((m) =>
      [
        m.town.name,
        m.town.district || '',
        m.town.lat,
        m.town.lng,
        m.nearestWarehouse.name,
        m.distanceKm,
        m.secondWarehouse?.name || '',
        m.secondDistance || '',
        m.overlapZone ? 'Yes' : 'No',
        Math.round(m.distanceKm * costPerKm),
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'hub_location_mapping.csv';
    link.click();
  };

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDir('asc'); }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
            <Target className="h-7 w-7 text-primary" />
            Eagle Eye HUB Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Madhya Pradesh Warehouse Territory Mapping & Optimization
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">₹/KM:</span>
            <Input
              type="number"
              value={costPerKm}
              onChange={(e) => setCostPerKm(Number(e.target.value) || 0)}
              className="w-20"
            />
          </div>
          <Button onClick={downloadCSV} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MapPin className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mappings.length}</p>
                <p className="text-xs text-muted-foreground">Total Towns</p>
              </div>
            </div>
          </CardContent>
        </Card>
        {analytics.map((a) => (
          <Card key={a.warehouseName}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${WAREHOUSE_COLORS[a.warehouseName]}20` }}
                >
                  <Warehouse className="h-5 w-5" style={{ color: WAREHOUSE_COLORS[a.warehouseName] }} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{a.townCount}</p>
                  <p className="text-xs text-muted-foreground">{a.warehouseName} ({a.percentage}%)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="charts" className="space-y-4">
        <TabsList className="grid grid-cols-5 w-full max-w-2xl">
          <TabsTrigger value="charts">Charts</TabsTrigger>
          <TabsTrigger value="map">Map View</TabsTrigger>
          <TabsTrigger value="table">Town List</TabsTrigger>
          <TabsTrigger value="overlap">Overlap</TabsTrigger>
          <TabsTrigger value="optimize">Optimize</TabsTrigger>
        </TabsList>

        {/* Charts Tab */}
        <TabsContent value="charts" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Town Distribution Pie */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Town Distribution by Warehouse</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}`}>
                        {pieData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Avg & Max Distance Bar */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Average & Max Distance per Warehouse</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={avgDistData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="avgDistance" name="Avg Distance (KM)" fill="#3b82f6" />
                      <Bar dataKey="maxDistance" name="Max Distance (KM)" fill="#f59e0b" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Cost Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Cost Impact per Warehouse</CardTitle>
                <CardDescription>Actual cost from shipment data vs estimated transport cost at ₹{costPerKm}/KM</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} />
                      <Legend />
                      <Bar dataKey="totalCost" name="Actual Cost (₹)" fill="#10b981" />
                      <Bar dataKey="estimatedTransportCost" name="Est. Transport Cost (₹)" fill="#8b5cf6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Top 20 Farthest Towns */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Top 20 Farthest Towns</CardTitle>
                <CardDescription>Towns with highest distance from assigned warehouse</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Town</TableHead>
                        <TableHead>Warehouse</TableHead>
                        <TableHead className="text-right">Distance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {top20Farthest.map((m, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{m.town.name}</TableCell>
                          <TableCell>
                            <Badge style={{ backgroundColor: WAREHOUSE_COLORS[m.nearestWarehouse.name], color: '#fff' }}>
                              {m.nearestWarehouse.name}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">{m.distanceKm} KM</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Map View Tab */}
        <TabsContent value="map">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Madhya Pradesh - Warehouse Territory Map</CardTitle>
              <CardDescription>Towns color-coded by assigned warehouse. Larger dots = farther from warehouse.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative bg-muted/30 rounded-lg border p-4" style={{ minHeight: '500px' }}>
                <MPMapView mappings={mappings} />
              </div>
              <div className="flex flex-wrap gap-4 mt-4 justify-center">
                {WAREHOUSES.map((wh) => (
                  <div key={wh.name} className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full border-2" style={{ backgroundColor: WAREHOUSE_COLORS[wh.name], borderColor: WAREHOUSE_COLORS[wh.name] }} />
                    <span className="text-sm">{wh.name} (Hub)</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Table Tab */}
        <TabsContent value="table">
          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <CardTitle className="text-lg">Complete Town Mapping</CardTitle>
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search town, warehouse, district..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[500px] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="cursor-pointer" onClick={() => toggleSort('name')}>
                        <div className="flex items-center gap-1">Town <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead>District</TableHead>
                      <TableHead className="cursor-pointer" onClick={() => toggleSort('warehouse')}>
                        <div className="flex items-center gap-1">Nearest Warehouse <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead className="cursor-pointer text-right" onClick={() => toggleSort('distance')}>
                        <div className="flex items-center gap-1 justify-end">Distance (KM) <ArrowUpDown className="h-3 w-3" /></div>
                      </TableHead>
                      <TableHead>2nd Nearest</TableHead>
                      <TableHead className="text-right">Est. Cost (₹)</TableHead>
                      <TableHead>Overlap</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMappings.map((m, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{m.town.name}</TableCell>
                        <TableCell className="text-muted-foreground">{m.town.district}</TableCell>
                        <TableCell>
                          <Badge style={{ backgroundColor: WAREHOUSE_COLORS[m.nearestWarehouse.name], color: '#fff' }}>
                            {m.nearestWarehouse.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">{m.distanceKm}</TableCell>
                        <TableCell className="text-muted-foreground">{m.secondWarehouse?.name} ({m.secondDistance} KM)</TableCell>
                        <TableCell className="text-right font-mono">₹{Math.round(m.distanceKm * costPerKm).toLocaleString()}</TableCell>
                        <TableCell>
                          {m.overlapZone && (
                            <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Overlap
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <p className="text-xs text-muted-foreground mt-2">Showing {filteredMappings.length} of {mappings.length} towns</p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Overlap Tab */}
        <TabsContent value="overlap">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                Overlap Zones (Distance Diff &lt; 20 KM)
              </CardTitle>
              <CardDescription>
                {overlapZones.length} towns are in overlap zones where two warehouses are nearly equidistant.
                These represent opportunities for flexible routing.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-h-[400px] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Town</TableHead>
                      <TableHead>1st Warehouse</TableHead>
                      <TableHead className="text-right">Distance</TableHead>
                      <TableHead>2nd Warehouse</TableHead>
                      <TableHead className="text-right">Distance</TableHead>
                      <TableHead className="text-right">Difference</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overlapZones.sort((a, b) => ((a.secondDistance || 0) - a.distanceKm) - ((b.secondDistance || 0) - b.distanceKm)).map((m, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{m.town.name}</TableCell>
                        <TableCell>
                          <Badge style={{ backgroundColor: WAREHOUSE_COLORS[m.nearestWarehouse.name], color: '#fff' }}>
                            {m.nearestWarehouse.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">{m.distanceKm} KM</TableCell>
                        <TableCell>
                          <Badge variant="outline">{m.secondWarehouse?.name}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">{m.secondDistance} KM</TableCell>
                        <TableCell className="text-right font-mono text-amber-600">
                          {Math.round(((m.secondDistance || 0) - m.distanceKm) * 10) / 10} KM
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Optimize Tab */}
        <TabsContent value="optimize" className="space-y-6">
          {/* Optimization Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Optimization Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Current State Summary */}
              <div>
                <h3 className="font-semibold mb-3">Current Warehouse Performance</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {analytics.map((a) => (
                    <div key={a.warehouseName} className="border rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: WAREHOUSE_COLORS[a.warehouseName] }} />
                        <span className="font-semibold">{a.warehouseName}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-muted-foreground">Towns Served</p>
                          <p className="font-bold">{a.townCount} ({a.percentage}%)</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Avg Distance</p>
                          <p className="font-bold">{a.avgDistance} KM</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Max Distance</p>
                          <p className="font-bold">{a.maxDistance} KM</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Shipments</p>
                          <p className="font-bold">{a.totalShipments.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Weight</p>
                          <p className="font-bold">{(a.totalWeight / 1000).toFixed(1)} T</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Total Cost</p>
                          <p className="font-bold">₹{(a.totalCost / 1000).toFixed(0)}K</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* New Warehouse Suggestion */}
              {newWarehouseSuggestion && (
                <div className="border-2 border-primary/30 rounded-lg p-5 bg-primary/5">
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    New Warehouse Recommendation
                  </h3>
                  <p className="text-muted-foreground mb-3">
                    Based on poorly served towns (distance &gt; 200 KM), a new warehouse at the following location would significantly reduce average delivery distance.
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Suggested Location</p>
                      <p className="font-bold">{newWarehouseSuggestion.lat}°N, {newWarehouseSuggestion.lng}°E</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Towns Benefited</p>
                      <p className="font-bold">{newWarehouseSuggestion.townCount}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Distance Reduction</p>
                      <p className="font-bold text-green-600">-{newWarehouseSuggestion.avgReduction} KM</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Est. Cost Savings</p>
                      <p className="font-bold text-green-600">
                        ₹{(newWarehouseSuggestion.avgReduction * newWarehouseSuggestion.townCount * costPerKm).toLocaleString()}/trip
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Key Insights */}
              <div>
                <h3 className="font-semibold mb-3">Key Insights</h3>
                <div className="space-y-2">
                  <InsightItem
                    type="info"
                    text={`${overlapZones.length} towns are in overlap zones - flexible routing possible between two warehouses`}
                  />
                  <InsightItem
                    type="warning"
                    text={`${top20Farthest.filter(t => t.distanceKm > 250).length} towns are more than 250 KM from nearest warehouse - consider last-mile partnerships`}
                  />
                  <InsightItem
                    type="success"
                    text={`Indore serves the most towns (${analytics.find(a => a.warehouseName === 'Indore')?.townCount || 0}) due to central-western location`}
                  />
                  <InsightItem
                    type="info"
                    text={`Total estimated transport cost at ₹${costPerKm}/KM: ₹${mappings.reduce((a, m) => a + m.distanceKm * costPerKm, 0).toLocaleString()}`}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InsightItem({ type, text }: { type: 'info' | 'warning' | 'success'; text: string }) {
  const colors = {
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    success: 'bg-green-50 text-green-700 border-green-200',
  };
  return (
    <div className={`px-4 py-2 rounded-lg border text-sm ${colors[type]}`}>
      {text}
    </div>
  );
}

// Simple SVG-based map of MP with positioned dots
function MPMapView({ mappings }: { mappings: TownMapping[] }) {
  // MP bounding box approx: lat 21.0-26.9, lng 74.0-83.0
  const minLat = 21.0, maxLat = 27.0;
  const minLng = 74.0, maxLng = 83.0;
  const width = 800, height = 500;

  const toX = (lng: number) => ((lng - minLng) / (maxLng - minLng)) * width;
  const toY = (lat: number) => height - ((lat - minLat) / (maxLat - minLat)) * height;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" style={{ maxHeight: '500px' }}>
      {/* Background */}
      <rect width={width} height={height} fill="transparent" />

      {/* MP approximate boundary (simplified polygon) */}
      <polygon
        points="120,380 80,320 60,250 90,200 130,160 180,130 220,100 280,80 350,60 420,50 500,55 560,70 620,85 680,100 720,130 740,180 730,250 700,300 660,340 620,380 560,400 500,410 430,420 360,430 280,420 200,400"
        fill="hsl(var(--muted))"
        fillOpacity="0.3"
        stroke="hsl(var(--border))"
        strokeWidth="2"
      />

      {/* Town dots */}
      {mappings.map((m, i) => {
        const x = toX(m.town.lng);
        const y = toY(m.town.lat);
        const r = Math.min(3 + m.distanceKm / 80, 8);
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={y}
              r={r}
              fill={WAREHOUSE_COLORS[m.nearestWarehouse.name]}
              opacity={0.7}
              stroke="white"
              strokeWidth={0.5}
            >
              <title>{`${m.town.name} → ${m.nearestWarehouse.name} (${m.distanceKm} KM)`}</title>
            </circle>
          </g>
        );
      })}

      {/* Warehouse hub markers */}
      {WAREHOUSES.map((wh, i) => {
        const x = toX(wh.lng);
        const y = toY(wh.lat);
        return (
          <g key={`wh-${i}`}>
            <circle cx={x} cy={y} r={12} fill={wh.color} stroke="white" strokeWidth={3} />
            <circle cx={x} cy={y} r={16} fill="none" stroke={wh.color} strokeWidth={2} strokeDasharray="4 2" />
            <text x={x} y={y - 20} textAnchor="middle" className="text-xs font-bold fill-foreground">
              {wh.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
