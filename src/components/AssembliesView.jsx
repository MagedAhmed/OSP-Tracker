import React, { useState } from 'react';
import { Icon } from './Icons';
import { supabase } from '../lib/supabaseClient';

const defaultTasks = ['Receiving', 'Measurement', 'Hand Make-up', 'Torquing', 'Pressure Testing'];

export default function AssembliesView({ data, fetchData }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [respPerson, setRespPerson] = useState('');
  const [location, setLocation] = useState('');
  const [selectedTools, setSelectedTools] = useState([]); // { toolId, qty }
  
  const [filterPerson, setFilterPerson] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [editingId, setEditingId] = useState(null);

  const editAssembly = (a) => {
    setEditingId(a.id);
    setName(a.name);
    setRespPerson(a.responsiblePersonId || '');
    setLocation(a.location || '');
    setSelectedTools([...(a.tools || [])]);
    setShowForm(true);
  };

  const deleteAssembly = async (a) => {
    if(!window.confirm('Are you sure you want to delete this assembly?')) return;
    
    // Restore tools quantities
    const toolsToUpdate = [];
    (a.tools || []).forEach(ot => {
      const t = data.tools.find(x => x.id === ot.toolId);
      if(t) toolsToUpdate.push({ id: t.id, availableQuantity: t.availableQuantity + ot.qty });
    });
    
    // Perform updates
    for (const tu of toolsToUpdate) {
      await supabase.from('tools').update({ availableQuantity: tu.availableQuantity }).eq('id', tu.id);
    }
    
    await supabase.from('assemblies').delete().eq('id', a.id);
    fetchData();
  };

  const createAssembly = async (e) => {
    e.preventDefault();
    if(!name) return;

    // Handle tool quantity updates
    let updatedToolsState = JSON.parse(JSON.stringify(data.tools));
    if (editingId) {
      const oldAssm = data.subAssemblies.find(x => x.id === editingId);
      if (oldAssm) {
        (oldAssm.tools || []).forEach(ot => {
          const t = updatedToolsState.find(x => x.id === ot.toolId);
          if (t) t.availableQuantity += ot.qty;
        });
      }
    }

    selectedTools.forEach(st => {
      const t = updatedToolsState.find(x => x.id === st.toolId);
      if(t) t.availableQuantity -= st.qty;
    });

    // Update tools in supabase
    const toolsToSave = [];
    selectedTools.forEach(st => {
      const t = updatedToolsState.find(x => x.id === st.toolId);
      if (t) toolsToSave.push({ id: t.id, availableQuantity: t.availableQuantity });
    });
    
    if (editingId) {
      const oldAssm = data.subAssemblies.find(x => x.id === editingId);
      if (oldAssm) {
         (oldAssm.tools || []).forEach(ot => {
             const t = updatedToolsState.find(x => x.id === ot.toolId);
             if (t && !toolsToSave.find(ts => ts.id === t.id)) {
                 toolsToSave.push({ id: t.id, availableQuantity: t.availableQuantity });
             }
         });
      }
    }

    for (const tu of toolsToSave) {
      await supabase.from('tools').update({ availableQuantity: tu.availableQuantity }).eq('id', tu.id);
    }

    if (editingId) {
      await supabase.from('assemblies').update({
        name,
        responsiblePersonId: respPerson || null,
        location: location || null,
        tools: selectedTools
      }).eq('id', editingId);
    } else {
      const defaultStart = new Date().toISOString().split('T')[0];
      const tasks = defaultTasks.map((tName, idx) => ({
          id: Date.now().toString() + idx,
          name: tName,
          assignedTo: [],
          startDate: defaultStart,
          dueDate: defaultStart,
          status: 'planned'
      }));

      await supabase.from('assemblies').insert({
        id: Date.now().toString(),
        name,
        responsiblePersonId: respPerson || null,
        location: location || null,
        tools: selectedTools,
        tasks
      });
    }
    
    fetchData();
    setName(''); setLocation(''); setSelectedTools([]); setShowForm(false); setEditingId(null); setRespPerson('');
  };

  const toggleExpand = (id) => {
    // Local state only for expanded, not strictly saved to DB unless you want to
    // For simplicity, we can just manage a local state of expanded IDs
  };

  const [expandedIds, setExpandedIds] = useState([]);
  const handleToggleExpand = (id) => {
    if (expandedIds.includes(id)) {
      setExpandedIds(expandedIds.filter(x => x !== id));
    } else {
      setExpandedIds([...expandedIds, id]);
    }
  };

  const updateTask = async (assmId, taskId, field, value) => {
    const assm = data.subAssemblies.find(a => a.id === assmId);
    if (!assm) return;
    const updatedTasks = (assm.tasks || []).map(t => t.id === taskId ? {...t, [field]: value} : t);
    await supabase.from('assemblies').update({ tasks: updatedTasks }).eq('id', assmId);
    fetchData();
  };

  const moveTask = async (assmId, taskId, direction) => {
    const assm = data.subAssemblies.find(a => a.id === assmId);
    if (!assm) return;
    const tasks = [...(assm.tasks || [])];
    const idx = tasks.findIndex(t => t.id === taskId);
    if(idx < 0) return;
    const newIdx = idx + direction;
    if(newIdx < 0 || newIdx >= tasks.length) return;
    const temp = tasks[idx];
    tasks[idx] = tasks[newIdx];
    tasks[newIdx] = temp;
    await supabase.from('assemblies').update({ tasks }).eq('id', assmId);
    fetchData();
  };

  const removeTask = async (assmId, taskId) => {
    const assm = data.subAssemblies.find(a => a.id === assmId);
    if (!assm) return;
    const tasks = (assm.tasks || []).filter(t => t.id !== taskId);
    await supabase.from('assemblies').update({ tasks }).eq('id', assmId);
    fetchData();
  };

  const addTask = async (assmId, tName) => {
    if(!tName) return;
    const assm = data.subAssemblies.find(a => a.id === assmId);
    if (!assm) return;
    const defaultStart = new Date().toISOString().split('T')[0];
    const newTask = {
      id: Date.now().toString(),
      name: tName,
      assignedTo: [],
      startDate: defaultStart,
      dueDate: defaultStart,
      status: 'planned'
    };
    const tasks = [...(assm.tasks || []), newTask];
    await supabase.from('assemblies').update({ tasks }).eq('id', assmId);
    fetchData();
  };

  const availableComponents = data.tools.filter(t => t.category === 'Sub-Assembly Component' && t.availableQuantity > 0);

  const filteredAssemblies = data.subAssemblies.filter(a => {
    if (filterPerson && a.responsiblePersonId !== filterPerson) return false;
    if (filterLocation && a.location !== filterLocation && (a.location || '').toLowerCase().indexOf(filterLocation.toLowerCase()) === -1) return false;
    return true;
  });

  return (
    <div className="glass-panel p-6 max-w-6xl mx-auto w-full flex-1 overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-bp-deep flex items-center gap-2">
          <Icon name="assembly" /> Sub-Assemblies Configuration
        </h2>
        <button onClick={() => { setShowForm(!showForm); setEditingId(null); setName(''); setLocation(''); setSelectedTools([]); setRespPerson(''); }} className="bg-bp text-white px-4 py-2 rounded-md font-medium hover:bg-bp-dark transition-colors flex items-center gap-2">
          <Icon name={showForm ? "chevronDown" : "plus"} /> {showForm ? "Cancel" : "New Sub-Assembly"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createAssembly} className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assembly Name</label>
              <input type="text" value={name} onChange={e=>setName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Responsible Person</label>
              <select value={respPerson} onChange={e=>setRespPerson(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp">
                <option value="">Select Person</option>
                {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location / Workshop</label>
              <select value={location} onChange={e=>setLocation(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required>
                <option value="">Select Location</option>
                {(data.locations || []).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Components</label>
            <div className="bg-white border border-gray-200 rounded-lg p-4 max-h-48 overflow-y-auto">
              {availableComponents.length === 0 ? <p className="text-sm text-gray-500">No components available in inventory.</p> : 
                availableComponents.map(t => {
                  const isSelected = selectedTools.find(st => st.toolId === t.id);
                  return (
                    <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div className="flex items-center gap-3">
                        <input type="checkbox" checked={!!isSelected} 
                          onChange={(e) => {
                            if(e.target.checked) setSelectedTools([...selectedTools, {toolId: t.id, qty: 1}]);
                            else setSelectedTools(selectedTools.filter(st => st.toolId !== t.id));
                          }} 
                          className="w-4 h-4 text-bp rounded border-gray-300"
                        />
                        <span className="text-sm font-medium">{t.name}</span>
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">{t.availableQuantity} avail</span>
                      </div>
                      {isSelected && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">Qty:</span>
                          <input type="number" min="1" max={t.availableQuantity} value={isSelected.qty}
                            onChange={e => {
                              const val = Math.min(parseInt(e.target.value) || 1, t.availableQuantity);
                              setSelectedTools(selectedTools.map(st => st.toolId === t.id ? {...st, qty: val} : st));
                            }}
                            className="w-16 px-2 py-1 border border-gray-300 rounded text-sm text-center"
                          />
                        </div>
                      )}
                    </div>
                  )
                })
              }
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="bg-bp hover:bg-bp-dark text-white px-8 py-2.5 rounded-md font-bold shadow-md transition-all transform hover:-translate-y-0.5">
              {editingId ? 'Update Assembly' : 'Create Assembly'}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-4 mb-4">
        <select value={filterPerson} onChange={e=>setFilterPerson(e.target.value)} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm">
          <option value="">All Responsible Persons</option>
          {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={filterLocation} onChange={e=>setFilterLocation(e.target.value)} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm">
          <option value="">All Locations</option>
          {(data.locations || []).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {filteredAssemblies.map(a => {
          const isExpanded = expandedIds.includes(a.id);
          return (
          <div key={a.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleToggleExpand(a.id)}>
              <div className="flex items-center gap-4">
                <div className="p-2 bg-bp-pale text-bp-dark rounded-lg">
                  <Icon name={isExpanded ? "chevronDown" : "chevronRight"} className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{a.name}</h3>
                  <div className="text-xs text-gray-500 flex gap-4 mt-1">
                    <span><strong>Resp:</strong> {data.people.find(p=>p.id===a.responsiblePersonId)?.name || 'None'}</span>
                    <span><strong>Loc:</strong> {(data.locations || []).find(l=>l.id===a.location)?.name || a.location}</span>
                    <span><strong>Components:</strong> {(a.tools || []).length}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                 <button onClick={() => editAssembly(a)} className="text-blue-500 text-xs font-bold px-3 py-1 bg-blue-50 hover:bg-blue-100 rounded">Edit</button>
                 <button onClick={() => deleteAssembly(a)} className="text-red-500 text-xs font-bold px-3 py-1 bg-red-50 hover:bg-red-100 rounded">Delete</button>
              </div>
            </div>

            {isExpanded && (
              <div className="p-4 bg-white">
                <h4 className="text-sm font-bold text-gray-700 mb-3 border-b pb-2">Task Workflow</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-600">
                      <tr>
                        <th className="px-4 py-2 rounded-tl-lg">Task</th>
                        <th className="px-4 py-2">Assigned To</th>
                        <th className="px-4 py-2">Start Date</th>
                        <th className="px-4 py-2">Due Date</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2 rounded-tr-lg">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(a.tasks || []).map((t, idx) => (
                        <tr key={t.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 font-medium text-gray-700">{t.name}</td>
                          <td className="px-4 py-2">
                            <select multiple value={t.assignedTo || []} onChange={e => {
                                const selected = Array.from(e.target.selectedOptions, option => option.value);
                                updateTask(a.id, t.id, 'assignedTo', selected);
                              }}
                              className="w-full text-xs p-1 border border-gray-300 rounded focus:border-bp" size="2">
                              {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                          </td>
                          <td className="px-4 py-2">
                            <input type="date" value={t.startDate} onChange={e=>updateTask(a.id, t.id, 'startDate', e.target.value)} className="p-1 text-xs border border-gray-300 rounded focus:border-bp"/>
                          </td>
                          <td className="px-4 py-2">
                            <input type="date" value={t.dueDate} onChange={e=>updateTask(a.id, t.id, 'dueDate', e.target.value)} className="p-1 text-xs border border-gray-300 rounded focus:border-bp"/>
                          </td>
                          <td className="px-4 py-2">
                            <button onClick={() => updateTask(a.id, t.id, 'status', t.status === 'completed' ? 'planned' : 'completed')}
                              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${t.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                              {t.status === 'completed' ? '✓ Completed' : 'Planned'}
                            </button>
                          </td>
                          <td className="px-4 py-2">
                            <div className="flex gap-1 items-center">
                              <button onClick={() => moveTask(a.id, t.id, -1)} disabled={idx===0} className="p-1 text-gray-500 hover:bg-gray-200 rounded disabled:opacity-50">↑</button>
                              <button onClick={() => moveTask(a.id, t.id, 1)} disabled={idx===(a.tasks || []).length-1} className="p-1 text-gray-500 hover:bg-gray-200 rounded disabled:opacity-50">↓</button>
                              <button onClick={() => removeTask(a.id, t.id)} className="p-1 text-red-500 hover:bg-red-50 rounded ml-2">✕</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td colSpan="6" className="p-2 bg-gray-50 border-t border-gray-100">
                          <div className="flex gap-2">
                            <input id={`newTaskName-${a.id}`} type="text" placeholder="Add a new task..." className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded focus:border-bp" />
                            <button onClick={() => {
                                const input = document.getElementById(`newTaskName-${a.id}`);
                                if(input && input.value) { addTask(a.id, input.value); input.value=''; }
                            }} className="bg-bp text-white px-4 py-1.5 rounded text-sm font-medium hover:bg-bp-dark transition-colors">Add Task</button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )})}
        {filteredAssemblies.length === 0 && <div className="text-center py-12 text-gray-500 bg-white border border-gray-200 rounded-xl">No sub-assemblies configured yet.</div>}
      </div>
    </div>
  );
}
