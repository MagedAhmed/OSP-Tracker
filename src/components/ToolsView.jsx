import React, { useState } from 'react';
import { Icon } from './Icons';
import { supabase } from '../lib/supabaseClient';

export default function ToolsView({ data, fetchData }) {
  const [toolName, setToolName] = useState('');
  const [category, setCategory] = useState('Sub-Assembly Component');
  const [supplierId, setSupplierId] = useState('');
  const [readyDate, setReadyDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState('Manufacturing');
  
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editTool, setEditTool] = useState({});

  const addTool = async (e) => {
    e.preventDefault();
    if(!toolName) return;
    const newTool = {
      id: Date.now().toString(),
      name: toolName,
      category,
      supplierId: supplierId || null,
      readyDate: readyDate || null,
      status,
      totalQuantity: parseInt(quantity),
      availableQuantity: parseInt(quantity)
    };
    await supabase.from('tools').insert(newTool);
    fetchData();
    setToolName(''); setQuantity(1); setStatus('Manufacturing');
  };

  const removeTool = async (id) => {
    if(!window.confirm('Delete this tool?')) return;
    await supabase.from('tools').delete().eq('id', id);
    fetchData();
  };

  const saveToolEdit = async () => {
    const t = data.tools.find(x => x.id === editingId);
    if (!t) return;
    const diff = editTool.totalQuantity - t.totalQuantity;
    const newAvail = Math.max(0, t.availableQuantity + diff);
    
    await supabase.from('tools').update({
      name: editTool.name,
      category: editTool.category,
      supplierId: editTool.supplierId || null,
      status: editTool.status,
      readyDate: editTool.readyDate || null,
      totalQuantity: editTool.totalQuantity,
      availableQuantity: newAvail
    }).eq('id', editingId);
    
    setEditingId(null);
    fetchData();
  };

  const filteredTools = data.tools.filter(t => {
    if (filterSupplier && t.supplierId !== filterSupplier) return false;
    if (filterStatus && t.status !== filterStatus) return false;
    return true;
  });

  return (
    <div className="glass-panel p-6 max-w-5xl mx-auto w-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-bp-deep flex items-center gap-2">
          <Icon name="tool" /> Inventory & Tools
        </h2>
      </div>

      <form onSubmit={addTool} className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8 bg-gray-50 p-4 rounded-lg border border-gray-200 items-end">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-500 mb-1">Tool/Component Name</label>
          <input type="text" value={toolName} onChange={e=>setToolName(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp" required />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Category</label>
          <select value={category} onChange={e=>setCategory(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp">
            <option>Sub-Assembly Component</option>
            <option>SIT Tool</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Supplier</label>
          <select value={supplierId} onChange={e=>setSupplierId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp">
            <option value="">Select Supplier</option>
            {data.suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
            <select value={status} onChange={e=>setStatus(e.target.value)} className="w-full px-2 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp text-sm">
              <option value="Manufacturing">Manufacturing</option>
              <option value="Shipping">Shipping</option>
              <option value="Delivered">Delivered</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
            <input type="date" value={readyDate} onChange={e=>setReadyDate(e.target.value)} className="w-full px-2 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Qty</label>
            <input type="number" min="1" value={quantity} onChange={e=>setQuantity(e.target.value)} className="w-full px-2 py-2 rounded-md border border-gray-300 focus:outline-none focus:border-bp text-sm" required />
          </div>
        </div>
        <div className="col-span-full flex justify-end">
          <button type="submit" className="bg-bp hover:bg-bp-dark text-white px-6 py-2 rounded-md font-medium transition-colors flex items-center gap-2">
            <Icon name="plus" /> Add to Inventory
          </button>
        </div>
      </form>

      <div className="flex gap-4 mb-4">
        <select value={filterSupplier} onChange={e=>setFilterSupplier(e.target.value)} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm">
          <option value="">All Suppliers (Provider)</option>
          {data.suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} className="px-3 py-1.5 rounded-md border border-gray-300 text-sm">
          <option value="">All Statuses</option>
          <option value="Manufacturing">Manufacturing</option>
          <option value="Shipping">Shipping</option>
          <option value="Delivered">Delivered</option>
        </select>
      </div>
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 font-medium text-gray-600">Category</th>
              <th className="px-4 py-3 font-medium text-gray-600">Supplier</th>
              <th className="px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="px-4 py-3 font-medium text-gray-600">Ready Date</th>
              <th className="px-4 py-3 font-medium text-gray-600">Available / Total</th>
              <th className="px-4 py-3 font-medium text-gray-600 w-16"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {filteredTools.map(t => {
              const supp = data.suppliers.find(s => s.id === t.supplierId);
              const isEditing = editingId === t.id;
              return (
                <tr key={t.id} className="hover:bg-gray-50">
                  {isEditing ? (
                    <>
                      <td className="px-2 py-2"><input type="text" value={editTool.name} onChange={e=>setEditTool({...editTool, name: e.target.value})} className="w-full p-1 border border-gray-300 rounded text-xs" /></td>
                      <td className="px-2 py-2">
                        <select value={editTool.category} onChange={e=>setEditTool({...editTool, category: e.target.value})} className="w-full p-1 border border-gray-300 rounded text-xs">
                          <option>Sub-Assembly Component</option>
                          <option>SIT Tool</option>
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <select value={editTool.supplierId} onChange={e=>setEditTool({...editTool, supplierId: e.target.value})} className="w-full p-1 border border-gray-300 rounded text-xs">
                          <option value="">-</option>
                          {data.suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </td>
                      <td className="px-2 py-2">
                        <select value={editTool.status} onChange={e=>setEditTool({...editTool, status: e.target.value})} className="w-full p-1 border border-gray-300 rounded text-xs">
                          <option value="Manufacturing">Manufacturing</option>
                          <option value="Shipping">Shipping</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>
                      <td className="px-2 py-2"><input type="date" value={editTool.readyDate || ''} onChange={e=>setEditTool({...editTool, readyDate: e.target.value})} className="w-full p-1 border border-gray-300 rounded text-xs" /></td>
                      <td className="px-2 py-2">
                        <input type="number" min="0" value={editTool.totalQuantity} onChange={e=>setEditTool({...editTool, totalQuantity: parseInt(e.target.value)})} className="w-16 p-1 border border-gray-300 rounded text-xs" />
                      </td>
                      <td className="px-2 py-2 text-right">
                        <button onClick={() => saveToolEdit()} className="text-green-600 hover:text-green-800 text-xs font-bold mr-2">Save</button>
                        <button onClick={() => setEditingId(null)} className="text-gray-500 hover:text-gray-700 text-xs">Cancel</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-medium text-gray-800">{t.name}</td>
                      <td className="px-4 py-3 text-gray-600">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${t.category === 'SIT Tool' ? 'bg-blue-100 text-blue-800' : 'bg-bp-pale text-bp-dark'}`}>
                          {t.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{supp ? supp.name : '-'}</td>
                      <td className="px-4 py-3 text-gray-600">{t.status || 'Manufacturing'}</td>
                      <td className="px-4 py-3 text-gray-600">{t.readyDate || '-'}</td>
                      <td className="px-4 py-3 font-medium">
                        <span className={t.availableQuantity === 0 ? 'text-red-500' : 'text-green-600'}>{t.availableQuantity}</span> 
                        <span className="text-gray-400 font-normal"> / {t.totalQuantity}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                         <button onClick={() => { setEditingId(t.id); setEditTool({...t}); }} className="text-blue-500 hover:text-blue-700 text-xs font-bold mr-2">Edit</button>
                         <button onClick={() => removeTool(t.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-full transition-colors">
                          <Icon name="plus" className="w-4 h-4 rotate-45 transform" />
                        </button>
                      </td>
                    </>
                  )}
                </tr>
              )
            })}
            {data.tools.length === 0 && <tr><td colSpan="6" className="text-center py-8 text-gray-500">Inventory is empty.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
