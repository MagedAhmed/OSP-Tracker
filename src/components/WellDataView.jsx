import React, { useState } from 'react';
import { Icon } from './Icons';
import { supabase } from '../lib/supabaseClient';

export default function WellDataView({ data, fetchData }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  
  const [locName, setLocName] = useState('');
  const [suppName, setSuppName] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editCompany, setEditCompany] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name) return;
    const newPerson = { id: Date.now().toString(), name, role, company };
    await supabase.from('people').insert(newPerson);
    fetchData();
    setName(''); setRole(''); setCompany('');
  };

  const removePerson = async (id) => {
    if(!window.confirm('Delete person?')) return;
    await supabase.from('people').delete().eq('id', id);
    fetchData();
  };

  const updatePerson = async (id) => {
    await supabase.from('people').update({ name: editName, role: editRole, company: editCompany }).eq('id', id);
    setEditingId(null);
    fetchData();
  };

  const addLocation = async (e) => {
    e.preventDefault();
    if (!locName) return;
    await supabase.from('locations').insert({ id: Date.now().toString(), name: locName });
    setLocName('');
    fetchData();
  };

  const removeLocation = async (id) => {
    await supabase.from('locations').delete().eq('id', id);
    fetchData();
  };

  const addSupplier = async (e) => {
    e.preventDefault();
    if (!suppName) return;
    await supabase.from('suppliers').insert({ id: Date.now().toString(), name: suppName });
    setSuppName('');
    fetchData();
  };

  const removeSupplier = async (id) => {
    await supabase.from('suppliers').delete().eq('id', id);
    fetchData();
  };

  return (
    <div className="glass-panel p-6 max-w-4xl mx-auto w-full">
      <h2 className="text-2xl font-bold text-bp-deep mb-6 flex items-center gap-2">
        <Icon name="users" /> Personnel Management
      </h2>
      
      <form onSubmit={handleAdd} className="flex gap-4 mb-8 bg-gray-50 p-4 rounded-lg border border-gray-200">
        <input type="text" placeholder="Full Name" value={name} onChange={e=>setName(e.target.value)} className="flex-1 px-4 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
        <input type="text" placeholder="Role / Position" value={role} onChange={e=>setRole(e.target.value)} className="flex-1 px-4 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" />
        <input type="text" placeholder="Company" value={company} onChange={e=>setCompany(e.target.value)} className="flex-1 px-4 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" />
        <button type="submit" className="bg-bp hover:bg-bp-dark text-white px-6 py-2 rounded-md font-medium transition-colors flex items-center gap-2">
          <Icon name="plus" /> Add Person
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.people.map(p => (
          <div key={p.id} className="bg-white border border-gray-200 p-4 rounded-lg flex justify-between items-center shadow-sm">
            {editingId === p.id ? (
              <div className="flex flex-col gap-2 w-full">
                <input type="text" value={editName} onChange={e=>setEditName(e.target.value)} className="px-2 py-1 rounded border border-gray-300 w-full" />
                <input type="text" value={editRole} onChange={e=>setEditRole(e.target.value)} className="px-2 py-1 rounded border border-gray-300 w-full" />
                <input type="text" value={editCompany} onChange={e=>setEditCompany(e.target.value)} className="px-2 py-1 rounded border border-gray-300 w-full" placeholder="Company" />
                <div className="flex gap-2">
                  <button onClick={() => updatePerson(p.id)} className="bg-bp text-white px-3 py-1 rounded text-sm flex-1">Save</button>
                  <button onClick={() => setEditingId(null)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-sm flex-1">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="flex justify-between w-full">
                <div>
                  <div className="font-semibold text-gray-800">{p.name}</div>
                  <div className="text-sm text-gray-500">{p.role || 'Unspecified Role'} {p.company ? `| ${p.company}` : ''}</div>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <button onClick={() => { setEditingId(p.id); setEditName(p.name); setEditRole(p.role); setEditCompany(p.company || ''); }} className="text-blue-500 hover:bg-blue-50 px-3 py-1.5 rounded-full transition-colors text-sm font-medium">Edit</button>
                  <button onClick={() => removePerson(p.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors"><Icon name="plus" className="w-5 h-5 rotate-45 transform" /></button>
                </div>
              </div>
            )}
          </div>
        ))}
        {data.people.length === 0 && <div className="col-span-full text-center text-gray-500 py-8">No personnel added yet.</div>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8 border-t pt-6">
        <div>
          <h2 className="text-xl font-bold text-bp-deep mb-4 flex items-center gap-2">
            <Icon name="tool" /> Locations Management
          </h2>
          <form onSubmit={addLocation} className="flex gap-2 mb-4">
            <input type="text" placeholder="Location Name" value={locName} onChange={e=>setLocName(e.target.value)} className="flex-1 px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
            <button type="submit" className="bg-bp hover:bg-bp-dark text-white px-4 py-2 rounded-md font-medium transition-colors">Add</button>
          </form>
          <div className="space-y-2">
            {(data.locations || []).map(l => (
              <div key={l.id} className="bg-white border border-gray-200 p-2 rounded flex justify-between items-center shadow-sm">
                <span className="font-medium text-gray-800">{l.name}</span>
                <button onClick={() => removeLocation(l.id)} className="text-red-500 hover:bg-red-50 p-1 rounded-full transition-colors"><Icon name="plus" className="w-4 h-4 rotate-45 transform" /></button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-bp-deep mb-4 flex items-center gap-2">
            <Icon name="tool" /> Suppliers Management
          </h2>
          <form onSubmit={addSupplier} className="flex gap-2 mb-4">
            <input type="text" placeholder="Supplier Name" value={suppName} onChange={e=>setSuppName(e.target.value)} className="flex-1 px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
            <button type="submit" className="bg-bp hover:bg-bp-dark text-white px-4 py-2 rounded-md font-medium transition-colors">Add</button>
          </form>
          <div className="space-y-2">
            {(data.suppliers || []).map(s => (
              <div key={s.id} className="bg-white border border-gray-200 p-2 rounded flex justify-between items-center shadow-sm">
                <span className="font-medium text-gray-800">{s.name}</span>
                <button onClick={() => removeSupplier(s.id)} className="text-red-500 hover:bg-red-50 p-1 rounded-full transition-colors"><Icon name="plus" className="w-4 h-4 rotate-45 transform" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
