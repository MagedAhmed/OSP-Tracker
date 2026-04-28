import React, { useState } from 'react';
import { Icon } from './Icons';
import { supabase } from '../lib/supabaseClient';

export default function SITsView({ data, fetchData }) {
  const [showForm, setShowForm] = useState(false);
  const [description, setDescription] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [location, setLocation] = useState('');
  const [assignedPersons, setAssignedPersons] = useState([]);
  const [selectedTools, setSelectedTools] = useState([]); // Sub-assemblies and SIT Tools
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');

  const [filterPerson, setFilterPerson] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [editingId, setEditingId] = useState(null);

  const editSIT = (sit) => {
    setEditingId(sit.id);
    setDescription(sit.description || '');
    setShortDesc(sit.shortDesc || '');
    setLocation(sit.location || '');
    setAssignedPersons([...(sit.assignedPersons || [])]);
    setSelectedTools([...(sit.tools || [])]);
    setStartDate(sit.startDate || '');
    setDueDate(sit.dueDate || '');
    setShowForm(true);
  };

  const deleteSIT = async (sit) => {
    if(!window.confirm('Are you sure you want to delete this SIT?')) return;
    await supabase.from('sits').delete().eq('id', sit.id);
    fetchData();
  };

  const updateSITDueDate = (tasks, currentDueDate) => {
    if (!tasks || tasks.length === 0) return currentDueDate;
    const validDates = tasks.map(t => new Date(t.dueDate)).filter(d => !isNaN(d.getTime()));
    if(validDates.length === 0) return currentDueDate;
    const maxDate = new Date(Math.max(...validDates));
    return maxDate.toISOString().split('T')[0];
  };

  const createSIT = async (e) => {
    e.preventDefault();
    if(!description) return;

    if (editingId) {
      const oldSit = data.sits.find(s => s.id === editingId);
      const newDueDate = updateSITDueDate(oldSit?.tasks || [], dueDate);
      await supabase.from('sits').update({
        description, shortDesc, location: location || null, assignedPersons, tools: selectedTools, startDate, dueDate: newDueDate
      }).eq('id', editingId);
    } else {
      const newSIT = {
        id: Date.now().toString(),
        description,
        shortDesc,
        location: location || null,
        assignedPersons,
        tools: selectedTools,
        startDate,
        dueDate,
        status: 'planned',
        tasks: []
      };
      await supabase.from('sits').insert(newSIT);
    }
    
    fetchData();
    setDescription(''); setShortDesc(''); setLocation(''); setAssignedPersons([]); setSelectedTools([]); setShowForm(false); setEditingId(null);
  };

  const moveTaskSIT = async (sitId, taskId, direction) => {
    const sit = data.sits.find(s => s.id === sitId);
    if (!sit) return;
    const tasks = [...(sit.tasks || [])];
    const idx = tasks.findIndex(t => t.id === taskId);
    if(idx < 0) return;
    const newIdx = idx + direction;
    if(newIdx < 0 || newIdx >= tasks.length) return;
    const temp = tasks[idx];
    tasks[idx] = tasks[newIdx];
    tasks[newIdx] = temp;
    await supabase.from('sits').update({ tasks }).eq('id', sitId);
    fetchData();
  };

  const removeTaskSIT = async (sitId, taskId) => {
    const sit = data.sits.find(s => s.id === sitId);
    if (!sit) return;
    const updatedTasks = (sit.tasks || []).filter(t => t.id !== taskId);
    const newDueDate = updateSITDueDate(updatedTasks, sit.dueDate);
    await supabase.from('sits').update({ tasks: updatedTasks, dueDate: newDueDate }).eq('id', sitId);
    fetchData();
  };

  const addTask = async (sitId, tName) => {
    if(!tName) return;
    const sit = data.sits.find(s => s.id === sitId);
    if (!sit) return;
    const defaultStart = new Date().toISOString().split('T')[0];
    const newTask = {
      id: Date.now().toString(),
      name: tName,
      assignedTo: [],
      startDate: defaultStart,
      dueDate: defaultStart,
      status: 'planned'
    };
    const updatedTasks = sit.tasks ? [...sit.tasks, newTask] : [newTask];
    const newDueDate = updateSITDueDate(updatedTasks, sit.dueDate);
    await supabase.from('sits').update({ tasks: updatedTasks, dueDate: newDueDate }).eq('id', sitId);
    fetchData();
  };

  const updateTask = async (sitId, taskId, field, value) => {
    const sit = data.sits.find(s => s.id === sitId);
    if (!sit) return;
    const updatedTasks = (sit.tasks || []).map(t => t.id === taskId ? {...t, [field]: value} : t);
    const newDueDate = updateSITDueDate(updatedTasks, sit.dueDate);
    await supabase.from('sits').update({ tasks: updatedTasks, dueDate: newDueDate }).eq('id', sitId);
    fetchData();
  };

  const updateSitStatus = async (sitId, newStatus) => {
    await supabase.from('sits').update({ status: newStatus }).eq('id', sitId);
    fetchData();
  };

  const sitTools = data.tools.filter(t => t.category === 'SIT Tool');

  const filteredSITs = data.sits.filter(s => {
    if (filterPerson && !(s.assignedPersons || []).includes(filterPerson)) return false;
    if (filterLocation && s.location !== filterLocation && (s.location || '').toLowerCase().indexOf(filterLocation.toLowerCase()) === -1) return false;
    return true;
  });

  return (
    <div className="glass-panel p-6 max-w-6xl mx-auto w-full flex-1 overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-bp-deep flex items-center gap-2">
          <Icon name="calendar" /> System Integration Tests (SIT)
        </h2>
        <button onClick={() => { setShowForm(!showForm); setEditingId(null); setDescription(''); setShortDesc(''); setLocation(''); setAssignedPersons([]); setSelectedTools([]); }} className="bg-bp text-white px-4 py-2 rounded-md font-medium hover:bg-bp-dark transition-colors flex items-center gap-2">
          <Icon name={showForm ? "chevronDown" : "plus"} /> {showForm ? "Cancel" : "New SIT"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={createSIT} className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-8 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="col-span-full md:col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Description</label>
              <textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" rows="2" required></textarea>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Short Description</label>
                <input type="text" value={shortDesc} onChange={e=>setShortDesc(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <select value={location} onChange={e=>setLocation(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required>
                  <option value="">Select Location</option>
                  {(data.locations || []).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assigned Personnel</label>
              <select multiple value={assignedPersons} onChange={e => setAssignedPersons(Array.from(e.target.selectedOptions, o => o.value))} className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:border-bp h-32">
                {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Items to Test (Sub-assemblies & Tools)</label>
              <select multiple value={selectedTools} onChange={e => setSelectedTools(Array.from(e.target.selectedOptions, o => o.value))} className="w-full p-2 border border-gray-300 rounded focus:outline-none focus:border-bp h-32 text-sm">
                <optgroup label="Sub-Assemblies">
                  {data.subAssemblies.map(a => <option key={`sa-${a.id}`} value={`sa-${a.id}`}>{a.name}</option>)}
                </optgroup>
                <optgroup label="SIT Tools">
                  {sitTools.map(t => <option key={`tool-${t.id}`} value={`tool-${t.id}`}>{t.name}</option>)}
                </optgroup>
              </select>
              <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple. Does not affect inventory.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" className="bg-bp hover:bg-bp-dark text-white px-8 py-2.5 rounded-md font-bold shadow-md transition-all transform hover:-translate-y-0.5">
              {editingId ? 'Update SIT' : 'Schedule SIT'}
            </button>
          </div>
        </form>
      )}

      <div className="flex gap-4 mb-4">
        <select value={filterPerson} onChange={e=>setFilterPerson(e.target.value)} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm">
          <option value="">All Assigned Persons</option>
          {data.people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={filterLocation} onChange={e=>setFilterLocation(e.target.value)} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm">
          <option value="">All Locations</option>
          {(data.locations || []).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSITs.map(sit => (
          <div key={sit.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-lg text-bp-deep">{sit.shortDesc}</h3>
              <div className="flex items-center gap-2">
                <button onClick={() => editSIT(sit)} className="text-blue-500 text-xs font-bold px-2 py-1 hover:bg-blue-50 rounded">Edit</button>
                <button onClick={() => deleteSIT(sit)} className="text-red-500 text-xs font-bold px-2 py-1 hover:bg-red-50 rounded">Delete</button>
                <span className="text-xs font-bold px-2 py-1 bg-blue-100 text-blue-800 rounded">{(sit.status || 'planned').toUpperCase()}</span>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-4 line-clamp-2">{sit.description}</p>
            <div className="text-xs text-gray-500 space-y-1">
              <p><strong className="text-gray-700">Location:</strong> {(data.locations || []).find(l=>l.id===sit.location)?.name || sit.location}</p>
              <p><strong className="text-gray-700">Dates:</strong> {sit.startDate} to {sit.dueDate}</p>
              <p><strong className="text-gray-700">Items:</strong> {(sit.tools || []).length} selected</p>
              <p><strong className="text-gray-700">Assigned:</strong> {(sit.assignedPersons || []).length} people</p>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100">
              <h4 className="text-sm font-bold text-gray-700 mb-2">Tasks</h4>
              {sit.tasks && sit.tasks.length > 0 && (
                <div className="space-y-2 mb-3">
                  {sit.tasks.map((t, idx) => (
                    <div key={t.id} className="flex justify-between items-center text-xs bg-gray-50 p-2 rounded">
                      <span className="font-medium text-gray-700">{t.name}</span>
                      <div className="flex flex-wrap items-center gap-2">
                         <div className="flex items-center gap-1">
                           <span className="text-gray-500">Start:</span>
                           <input type="date" value={t.startDate} onChange={e=>updateTask(sit.id, t.id, 'startDate', e.target.value)} className="p-1 text-xs border border-gray-300 rounded focus:border-bp"/>
                         </div>
                         <div className="flex items-center gap-1">
                           <span className="text-gray-500">End:</span>
                           <input type="date" value={t.dueDate} onChange={e=>updateTask(sit.id, t.id, 'dueDate', e.target.value)} className="p-1 text-xs border border-gray-300 rounded focus:border-bp"/>
                         </div>
                      </div>
                      <div className="flex items-center gap-1">
                         <button onClick={() => moveTaskSIT(sit.id, t.id, -1)} disabled={idx===0} className="p-1 text-gray-500 hover:bg-gray-200 rounded disabled:opacity-50">↑</button>
                         <button onClick={() => moveTaskSIT(sit.id, t.id, 1)} disabled={idx===sit.tasks.length-1} className="p-1 text-gray-500 hover:bg-gray-200 rounded disabled:opacity-50">↓</button>
                         <button onClick={() => updateTask(sit.id, t.id, 'status', t.status === 'completed' ? 'planned' : 'completed')}
                           className={`px-2 py-1 rounded-full ${t.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'} ml-1`}>
                           {t.status === 'completed' ? '✓' : 'Planned'}
                         </button>
                         <button onClick={() => removeTaskSIT(sit.id, t.id)} className="p-1 text-red-500 hover:bg-red-50 rounded ml-1">✕</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input id={`newSITTask-${sit.id}`} type="text" placeholder="Add a new task..." className="flex-1 px-2 py-1.5 text-xs border border-gray-300 rounded focus:border-bp" />
                <button onClick={() => {
                    const input = document.getElementById(`newSITTask-${sit.id}`);
                    if(input && input.value) { addTask(sit.id, input.value); input.value=''; }
                }} className="bg-bp text-white px-3 py-1.5 rounded text-xs hover:bg-bp-dark transition-colors">Add Task</button>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
              <button onClick={() => updateSitStatus(sit.id, sit.status === 'completed' ? 'planned' : 'completed')} 
                className={`text-xs font-bold px-4 py-1.5 rounded-md transition-colors ${sit.status === 'completed' ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                {sit.status === 'completed' ? 'Mark Planned' : 'Mark Completed'}
              </button>
            </div>
          </div>
        ))}
        {filteredSITs.length === 0 && <div className="col-span-full text-center py-12 text-gray-500 bg-white border border-gray-200 rounded-xl">No SITs scheduled yet.</div>}
      </div>
    </div>
  );
}
