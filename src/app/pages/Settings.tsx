import { Settings as SettingsIcon, User, Bell, Wifi, Database, Shield, HelpCircle } from "lucide-react";
import { useLiveData } from "../../contexts/LiveDataContext";

export default function Settings() {
  const { metrics, loading, error } = useLiveData();
  const isConnected = !error && metrics != null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2933]">Settings</h1>
        <p className="text-sm text-[#6B7280] mt-1">Configure your system preferences and account settings</p>
      </div>

      {/* Settings Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Settings */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-[#1F2933]">Profile Settings</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Farm Name</label>
              <input 
                type="text" 
                defaultValue="Green Valley Farm" 
                className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Owner Name</label>
              <input 
                type="text" 
                defaultValue="John Farmer" 
                className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Email</label>
              <input 
                type="email" 
                defaultValue="john@greenvalley.farm" 
                className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]"
              />
            </div>

            <button className="w-full px-4 py-2 bg-gradient-to-r from-[#1B7F5C] to-[#38B48B] text-white rounded-lg font-medium hover:shadow-md transition-shadow">
              Save Changes
            </button>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#4DA8DA] to-[#2563EB] flex items-center justify-center">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-[#1F2933]">Notifications</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1F2933]">System Alerts</p>
                <p className="text-xs text-[#6B7280]">Critical system notifications</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-[#1B7F5C]" />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Pump Status Updates</p>
                <p className="text-xs text-[#6B7280]">Pump health and maintenance alerts</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-[#1B7F5C]" />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Disease Detection</p>
                <p className="text-xs text-[#6B7280]">AI crop disease notifications</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-[#1B7F5C]" />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Water Level Alerts</p>
                <p className="text-xs text-[#6B7280]">Tank level notifications</p>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-[#1B7F5C]" />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1F2933]">AI Recommendations</p>
                <p className="text-xs text-[#6B7280]">Daily optimization suggestions</p>
              </div>
              <input type="checkbox" className="w-5 h-5 accent-[#1B7F5C]" />
            </div>
          </div>
        </div>

        {/* System Configuration */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-[#1F2933]">System Configuration</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Tank Capacity (Liters)</label>
              <input 
                type="number" 
                defaultValue="20000" 
                className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Number of Irrigation Zones</label>
              <input 
                type="number" 
                defaultValue="4" 
                className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Primary Crop Type</label>
              <select className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]">
                <option>Wheat</option>
                <option>Rice</option>
                <option>Corn</option>
                <option>Vegetables</option>
                <option>Mixed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1F2933] mb-2">Farm Area (Hectares)</label>
              <input 
                type="number" 
                defaultValue="7.5" 
                step="0.1"
                className="w-full px-4 py-2 bg-[#F5F7FA] border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B7F5C]"
              />
            </div>
          </div>
        </div>

        {/* IoT & Connectivity */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#22C55E] to-[#16A34A] flex items-center justify-center">
              <Wifi className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-[#1F2933]">IoT & Connectivity</h3>
          </div>
          
          <div className="space-y-4">
            <div className={`flex items-center justify-between p-3 rounded-lg ${isConnected ? "bg-[#ECFDF5]" : "bg-[#FEF3C7]"}`}>
              <div>
                <p className="text-sm font-medium text-[#1F2933]">IoT Gateway</p>
                <p className="text-xs text-[#6B7280]">Status: {isConnected ? "Connected" : loading ? "Connecting..." : "Disconnected"}</p>
              </div>
              <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-[#22C55E] animate-pulse" : "bg-[#F59E0B]"}`}></div>
            </div>

            <div className={`flex items-center justify-between p-3 rounded-lg ${isConnected ? "bg-[#ECFDF5]" : "bg-[#F5F7FA]"}`}>
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Live Data</p>
                <p className="text-xs text-[#6B7280]">
                  {isConnected ? `Tank: ${Math.round(metrics?.tankLevel ?? 0)}% | Pump: ${Math.round(metrics?.pumpHealth ?? 0)}%` : "No sensor data"}
                </p>
              </div>
              <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-[#22C55E] animate-pulse" : "bg-gray-400"}`}></div>
            </div>

            <div className="flex items-center justify-between p-3 bg-[#E0F2FE] rounded-lg">
              <div>
                <p className="text-sm font-medium text-[#1F2933]">Cloud Sync</p>
                <p className="text-xs text-[#6B7280]">Last sync: 2 min ago</p>
              </div>
              <div className="w-2 h-2 bg-[#4DA8DA] rounded-full animate-pulse"></div>
            </div>

            <button className="w-full px-4 py-2 bg-gray-100 text-[#1F2933] rounded-lg font-medium hover:bg-gray-200 transition-colors">
              View Device Status
            </button>
          </div>
        </div>

        {/* Data & Privacy */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] flex items-center justify-center">
              <Database className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-[#1F2933]">Data & Privacy</h3>
          </div>
          
          <div className="space-y-3">
            <button className="w-full px-4 py-3 bg-[#F5F7FA] rounded-lg text-left hover:bg-gray-200 transition-colors">
              <p className="text-sm font-medium text-[#1F2933]">Export All Data</p>
              <p className="text-xs text-[#6B7280]">Download your farm data</p>
            </button>

            <button className="w-full px-4 py-3 bg-[#F5F7FA] rounded-lg text-left hover:bg-gray-200 transition-colors">
              <p className="text-sm font-medium text-[#1F2933]">Data Retention Policy</p>
              <p className="text-xs text-[#6B7280]">Manage data storage settings</p>
            </button>

            <button className="w-full px-4 py-3 bg-[#FEE2E2] rounded-lg text-left hover:bg-red-100 transition-colors">
              <p className="text-sm font-medium text-[#EF4444]">Delete All Data</p>
              <p className="text-xs text-[#6B7280]">Permanently remove all records</p>
            </button>
          </div>
        </div>

        {/* Security */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#EF4444] to-[#DC2626] flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-[#1F2933]">Security</h3>
          </div>
          
          <div className="space-y-3">
            <button className="w-full px-4 py-3 bg-[#F5F7FA] rounded-lg text-left hover:bg-gray-200 transition-colors">
              <p className="text-sm font-medium text-[#1F2933]">Change Password</p>
              <p className="text-xs text-[#6B7280]">Update your account password</p>
            </button>

            <button className="w-full px-4 py-3 bg-[#F5F7FA] rounded-lg text-left hover:bg-gray-200 transition-colors">
              <p className="text-sm font-medium text-[#1F2933]">Two-Factor Authentication</p>
              <p className="text-xs text-[#6B7280]">Enable 2FA for extra security</p>
            </button>

            <button className="w-full px-4 py-3 bg-[#F5F7FA] rounded-lg text-left hover:bg-gray-200 transition-colors">
              <p className="text-sm font-medium text-[#1F2933]">Active Sessions</p>
              <p className="text-xs text-[#6B7280]">Manage logged-in devices</p>
            </button>
          </div>
        </div>
      </div>

      {/* Help & Support */}
      <div className="bg-gradient-to-br from-[#1B7F5C] to-[#38B48B] rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <HelpCircle className="w-6 h-6" />
              <h3 className="text-lg font-semibold">Help & Support</h3>
            </div>
            <p className="text-sm opacity-90 mb-4">Need assistance with your smart irrigation system?</p>
            <div className="flex gap-3">
              <button className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg hover:bg-white/30 transition-colors">
                View Documentation
              </button>
              <button className="px-4 py-2 bg-white text-[#1B7F5C] rounded-lg font-medium hover:bg-gray-100 transition-colors">
                Contact Support
              </button>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-90">Version</p>
            <p className="text-xl font-bold">2.4.1</p>
          </div>
        </div>
      </div>
    </div>
  );
}
