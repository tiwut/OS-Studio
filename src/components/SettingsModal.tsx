import { useState, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Download, Loader2, Cpu, Database, Network } from 'lucide-react';
import axios from 'axios';
import { motion, AnimatePresence } from 'motion/react';
import { clsx } from 'clsx';

interface SettingsModalProps {
  onClose: () => void;
}

interface Dependency {
  name: string;
  installed: boolean;
}

export function SettingsModal({ onClose }: SettingsModalProps) {
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'deps' | 'vm' | 'general'>('deps');

  const [settings, setSettings] = useState<any>({});
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    fetchDependencies();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/settings');
      setSettings(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const saveSettings = async (newSettings: any) => {
    setSavingSettings(true);
    try {
      const updated = { ...settings, ...newSettings };
      await axios.post('/api/settings', updated);
      setSettings(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingSettings(false);
    }
  };

  const fetchDependencies = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/dependencies');
      setDependencies(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInstall = (depName: string, pkgManager: string) => {
    let cmd = '';
    switch(pkgManager) {
      case 'brew': cmd = `brew install ${depName}`; break;
      case 'apt': cmd = `sudo apt-get update && sudo apt-get install -y ${depName}`; break;
      case 'pacman': cmd = `sudo pacman -S --noconfirm ${depName}`; break;
      case 'dnf': cmd = `sudo dnf install -y ${depName}`; break;
      case 'choco': cmd = `choco install ${depName} -y`; break;
      default: cmd = `sudo apt-get install -y ${depName}`;
    }
    
    window.dispatchEvent(new CustomEvent('terminal:execute', { detail: cmd }));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-slate-900 w-full max-w-2xl border border-slate-800 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-800">
          <h2 className="font-bold text-lg text-white">OS-Studio Settings</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-48 border-r border-slate-800 bg-slate-950 py-4">
            <TabButton 
              active={activeTab === 'deps'} 
              onClick={() => setActiveTab('deps')} 
              icon={<Download size={16} />}
              label="Dependencies"
            />
            <TabButton 
              active={activeTab === 'vm'} 
              onClick={() => setActiveTab('vm')} 
              icon={<Cpu size={16} />}
              label="VM Settings"
            />
            <TabButton 
              active={activeTab === 'general'} 
              onClick={() => setActiveTab('general')} 
              icon={<Database size={16} />}
              label="General"
            />
          </div>

          <div className="flex-1 p-6 overflow-auto bg-slate-950 text-slate-300">
            {activeTab === 'deps' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-white font-semibold mb-1">Toolchain & Debugging</h3>
                  <p className="text-xs text-slate-500 mb-4">Verification of essential tools for OS development on this container.</p>
                  
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-2">
                       <Loader2 className="animate-spin text-[#007acc]" size={32} />
                       <span className="text-sm text-[#555]">Scanning environment...</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {dependencies.map((dep) => (
                        <div key={dep.name} className="flex items-center justify-between p-3 rounded bg-slate-900 border border-slate-800">
                           <div className="flex items-center gap-3">
                              {dep.installed ? (
                                <CheckCircle size={18} className="text-emerald-500" />
                              ) : (
                                <AlertCircle size={18} className="text-red-500" />
                              )}
                              <span className="font-mono text-sm text-slate-200">{dep.name}</span>
                           </div>
                           {!dep.installed && (
                             <div className="flex items-center gap-1">
                               <button onClick={() => handleInstall(dep.name, 'apt')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded" title="Debian / Ubuntu">APT</button>
                               <button onClick={() => handleInstall(dep.name, 'pacman')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded" title="Arch Linux">PACMAN</button>
                               <button onClick={() => handleInstall(dep.name, 'dnf')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded" title="Fedora / RHEL">DNF</button>
                               <button onClick={() => handleInstall(dep.name, 'brew')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded" title="macOS / Linuxbrew">BREW</button>
                               <button onClick={() => handleInstall(dep.name, 'choco')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded" title="Windows">CHOCO</button>
                             </div>
                           )}
                           {dep.installed && (
                             <span className="text-[10px] uppercase font-black text-emerald-500">Installed</span>
                           )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'vm' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-white font-semibold mb-4">QEMU Virtualization Settings</h3>
                  <div className="space-y-4">
                    <Field label="Memory (MiB)" description="Allocated RAM for the virtual machine">
                       <input 
                         type="number" 
                         value={settings.memory || 512} 
                         onChange={e => saveSettings({ memory: parseInt(e.target.value) })}
                         className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm outline-none focus:border-sky-500 text-slate-300" 
                       />
                    </Field>
                    <Field label="CPU Architecture" description="Emulated CPU target">
                       <select 
                         value={settings.arch || 'x86_64'}
                         onChange={e => saveSettings({ arch: e.target.value })}
                         className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm outline-none focus:border-sky-500 text-slate-300"
                       >
                          <option value="x86_64">x86_64</option>
                          <option value="i386">i386</option>
                          <option value="aarch64">AArch64</option>
                       </select>
                    </Field>
                    <Field label="Binary/ISO Path" description="Path to your built .iso or .bin file relative to workspace">
                       <input 
                         type="text" 
                         value={settings.isoPath || ''} 
                         placeholder="build/my-os.iso"
                         onChange={e => saveSettings({ isoPath: e.target.value })}
                         className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm outline-none focus:border-sky-500 text-slate-300" 
                       />
                    </Field>
                    <div className="flex items-center gap-2 mt-4">
                       <input 
                         type="checkbox" 
                         id="kvm" 
                         checked={settings.kvm !== false}
                         onChange={e => saveSettings({ kvm: e.target.checked })}
                       />
                       <label htmlFor="kvm" className="text-sm">Enable KVM Acceleration (if available)</label>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
             {activeTab === 'general' && (
               <div className="space-y-6">
                 <div>
                  <h3 className="text-white font-semibold mb-4">General Settings</h3>
                  <div className="space-y-4">
                    <Field label="Build Command" description="Command to run before starting the VM (e.g. 'make iso')">
                       <input 
                         type="text" 
                         value={settings.buildCommand || ''} 
                         placeholder="make iso"
                         onChange={e => saveSettings({ buildCommand: e.target.value })}
                         className="w-full bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm outline-none focus:border-sky-500 text-slate-300" 
                       />
                    </Field>
                  </div>
                </div>
               </div>
             )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={clsx(
        "w-full text-left px-4 py-2 text-sm flex items-center gap-3 transition-colors",
        active ? "bg-slate-900 text-white border-l-2 border-sky-400" : "text-slate-500 hover:bg-slate-900/50 hover:text-slate-300"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Field({ label, description, children }: { label: string, description: string, children: any }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-semibold text-white">{label}</label>
      <p className="text-[10px] text-slate-500">{description}</p>
      {children}
    </div>
  );
}
