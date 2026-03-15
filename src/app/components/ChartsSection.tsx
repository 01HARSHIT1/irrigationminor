import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const waterUsageData = [
  { day: "Mar 1", usage: 450 },
  { day: "Mar 5", usage: 420 },
  { day: "Mar 9", usage: 480 },
  { day: "Mar 13", usage: 390 },
  { day: "Mar 17", usage: 430 },
  { day: "Mar 21", usage: 410 },
  { day: "Mar 25", usage: 380 },
  { day: "Mar 29", usage: 400 },
];

const soilMoistureData = [
  { day: "Mar 1", moisture: 38 },
  { day: "Mar 5", moisture: 42 },
  { day: "Mar 9", moisture: 45 },
  { day: "Mar 13", moisture: 41 },
  { day: "Mar 17", moisture: 43 },
  { day: "Mar 21", moisture: 44 },
  { day: "Mar 25", moisture: 40 },
  { day: "Mar 29", moisture: 42 },
];

const cropHealthData = [
  { week: "Week 1", health: 85 },
  { week: "Week 2", health: 88 },
  { week: "Week 3", health: 90 },
  { week: "Week 4", health: 92 },
];

export function ChartsSection() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Water Usage Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Water Usage (Last 30 Days)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={waterUsageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="day" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Liters', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Bar dataKey="usage" fill="#4DA8DA" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Soil Moisture Trend */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Soil Moisture Trend</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={soilMoistureData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="day" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Moisture %', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="moisture" 
                stroke="#38B48B" 
                strokeWidth={3}
                dot={{ fill: '#38B48B', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Crop Health Score History */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 lg:col-span-2">
        <h3 className="text-lg font-semibold text-[#1F2933] mb-4">Crop Health Score History</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cropHealthData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="week" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} label={{ value: 'Health Score', angle: -90, position: 'insideLeft', style: { fontSize: '12px', fill: '#6B7280' } }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #E5E7EB', 
                  borderRadius: '8px',
                  fontSize: '12px'
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="health" 
                stroke="#22C55E" 
                strokeWidth={3}
                dot={{ fill: '#22C55E', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
