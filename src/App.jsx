import { useState, useEffect, useCallback } from 'react'
import { Icon } from './components/Icons'
import Auth from './components/Auth'
import WellDataView from './components/WellDataView'
import ToolsView from './components/ToolsView'
import AssembliesView from './components/AssembliesView'
import SITsView from './components/SITsView'
import GanttView from './components/GanttView'
import { supabase } from './lib/supabaseClient'

const initialData = {
  wellDetails: { wellName: '', rigName: '', location: '' },
  people: [],
  suppliers: [],
  locations: [],
  tools: [],
  subAssemblies: [],
  sits: []
};

function App() {
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState('well data');

  const [data, setData] = useState(initialData);

  const fetchData = useCallback(async () => {
    const [{ data: people }, { data: locations }, { data: suppliers }, { data: tools }, { data: assemblies }, { data: sits }] = await Promise.all([
      supabase.from('people').select('*'),
      supabase.from('locations').select('*'),
      supabase.from('suppliers').select('*'),
      supabase.from('tools').select('*'),
      supabase.from('assemblies').select('*'),
      supabase.from('sits').select('*')
    ]);

    setData({
      wellDetails: { wellName: '', rigName: '', location: '' },
      people: people || [],
      locations: locations || [],
      suppliers: suppliers || [],
      tools: tools || [],
      subAssemblies: assemblies || [],
      sits: sits || []
    });
  }, []);

  useEffect(() => {
    if (session) {
      fetchData();
    }
  }, [session, fetchData]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // const updateData = (key, newData) => {
  //   setData(prev => ({ ...prev, [key]: newData }));
  // };

  if (!session) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <header className="bg-bp-deep text-white shadow-md z-10 relative">
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 w-1/4">
            <img src="https://upload.wikimedia.org/wikipedia/en/d/d2/BP_Helios_logo.svg" alt="BP Logo" className="w-10 h-10 object-contain" />
            <h1 className="text-xl font-bold tracking-wide hidden lg:block">On-Shore Preparation MATE</h1>
          </div>
          
          <nav className="flex space-x-2 bg-bp-dark p-1.5 rounded-lg flex-1 justify-center max-w-3xl shadow-inner">
            {['well data', 'tools', 'assemblies', 'sits', 'gantt'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-5 py-2 rounded-md text-sm font-medium transition-all capitalize flex flex-1 justify-center items-center gap-2 ${activeTab === tab ? 'bg-bp text-white shadow-md transform scale-[1.02]' : 'text-gray-300 hover:text-white hover:bg-bp/50'}`}
              >
                <Icon name={
                  tab === 'well data' ? 'users' : 
                  tab === 'tools' ? 'tool' : 
                  tab === 'assemblies' ? 'assembly' : 
                  tab === 'sits' ? 'assembly' : 'calendar'
                } className="w-4 h-4" />
                {tab === 'sits' ? 'SITs' : tab}
              </button>
            ))}
          </nav>

          <div className="flex items-center justify-end w-1/4">
            <div className="relative group">
              <div className="flex items-center gap-3 cursor-pointer p-2 hover:bg-bp-dark rounded-lg transition-colors">
                <div className="text-right hidden md:block">
                  <div className="text-sm font-bold">{session?.user?.email?.split('@')[0] || 'User'}</div>
                  <div className="text-xs text-gray-300 opacity-80">{session?.user?.email}</div>
                </div>
                <div className="w-11 h-11 bg-white text-bp-deep rounded-full flex items-center justify-center font-bold text-lg shadow-sm border-2 border-bp-pale">
                  {(session?.user?.email?.[0] || 'U').toUpperCase()}
                </div>
              </div>
              
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right z-50">
                <div className="p-4 border-b border-gray-100">
                  <p className="text-sm font-bold text-gray-800">My Profile</p>
                  <p className="text-xs text-gray-500 truncate mt-1">{session?.user?.email}</p>
                </div>
                <div className="p-2">
                  <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md transition-colors flex items-center gap-2 mb-1">
                    <Icon name="users" className="w-4 h-4" /> Profile Settings
                  </button>
                  <button onClick={() => supabase.auth.signOut()} className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors flex items-center gap-2">
                    <Icon name="plus" className="w-4 h-4 rotate-45 transform" /> Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-6 overflow-hidden flex flex-col">
        {activeTab === 'well data' && <WellDataView data={data} fetchData={fetchData} />}
        {activeTab === 'tools' && <ToolsView data={data} fetchData={fetchData} />}
        {activeTab === 'assemblies' && <AssembliesView data={data} fetchData={fetchData} />}
        {activeTab === 'sits' && <SITsView data={data} fetchData={fetchData} />}
        {activeTab === 'gantt' && <GanttView data={data} fetchData={fetchData} />}
      </main>
    </div>
  );
}

export default App;
