import React, { useState } from 'react';
import { Icon } from './Icons';

export default function GanttView({ data }) {
  const [mode, setMode] = useState('assemblies'); // assemblies or sits
  const [expandedGroups, setExpandedGroups] = useState({});
  const [zoom, setZoom] = useState(40);

  const toggleGroup = (id) => setExpandedGroups(prev => ({...prev, [id]: !prev[id]}));

  // Calculate Date Range
  const allDates = [];
  const today = new Date();
  today.setHours(0,0,0,0);

  const parseDateLocal = (dateStr) => {
    if(!dateStr) return null;
    const parts = dateStr.split('-');
    if(parts.length === 3) return new Date(parts[0], parts[1]-1, parts[2], 0, 0, 0, 0);
    const d = new Date(dateStr);
    d.setHours(0,0,0,0);
    return d;
  };

  if(mode === 'assemblies') {
    data.subAssemblies.forEach(a => {
      (a.tasks || []).forEach(t => {
        if(t.startDate) allDates.push(parseDateLocal(t.startDate));
        if(t.dueDate) allDates.push(parseDateLocal(t.dueDate));
      });
    });
  } else {
    data.sits.forEach(s => {
      if(s.startDate) allDates.push(parseDateLocal(s.startDate));
      if(s.dueDate) allDates.push(parseDateLocal(s.dueDate));
      if(s.tasks) {
        s.tasks.forEach(t => {
          if(t.startDate) allDates.push(parseDateLocal(t.startDate));
          if(t.dueDate) allDates.push(parseDateLocal(t.dueDate));
        });
      }
    });
  }

  let minDate = new Date(); minDate.setHours(0,0,0,0); minDate.setDate(minDate.getDate() - 5);
  let maxDate = new Date(); maxDate.setHours(0,0,0,0); maxDate.setDate(maxDate.getDate() + 30);

  const validDates = allDates.filter(d => d && !isNaN(d.getTime()));
  if(validDates.length > 0) {
    const sorted = validDates.sort((a,b) => a - b);
    const earliest = new Date(sorted[0]); earliest.setDate(earliest.getDate() - 3);
    const latest = new Date(sorted[sorted.length-1]); latest.setDate(latest.getDate() + 7);
    if(earliest < minDate) minDate = earliest;
    if(latest > maxDate) maxDate = latest;
  }

  const dateColumns = [];
  let curr = new Date(minDate);
  while(curr <= maxDate) {
    dateColumns.push(new Date(curr));
    curr.setDate(curr.getDate() + 1);
    curr.setHours(0,0,0,0);
  }

  const months = [];
  let currentMonthStr = "";
  let currentMonthCount = 0;
  dateColumns.forEach((d) => {
    const mStr = d.toLocaleString('default', { month: 'short', year: 'numeric' });
    if (mStr !== currentMonthStr) {
      if (currentMonthStr) {
        months.push({ label: currentMonthStr, count: currentMonthCount });
      }
      currentMonthStr = mStr;
      currentMonthCount = 1;
    } else {
      currentMonthCount++;
    }
  });
  if (currentMonthCount > 0) {
    months.push({ label: currentMonthStr, count: currentMonthCount });
  }

  const getColIndex = (dateStr) => {
    const d = parseDateLocal(dateStr);
    if(!d) return -1;
    return dateColumns.findIndex(col => 
      col.getFullYear() === d.getFullYear() && 
      col.getMonth() === d.getMonth() && 
      col.getDate() === d.getDate()
    );
  };

  const getTaskColor = (status, dueDateStr) => {
    if (status === 'completed') return 'bg-bp'; // Green
    if (!dueDateStr) return 'bg-blue-500'; // Blue (Planned)
    const due = parseDateLocal(dueDateStr);
    if (due < today) return 'bg-red-500'; // Red (Overdue)
    return 'bg-blue-500'; // Blue (Planned)
  };

  return (
    <div className="glass-panel w-full flex-1 flex flex-col overflow-hidden bg-white">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <div className="flex items-center gap-6">
          <h2 className="text-xl font-bold text-bp-deep flex items-center gap-2">
            <Icon name="calendar" /> Timeline Overview
          </h2>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="font-medium">Zoom:</span>
            <input type="range" min="20" max="100" value={zoom} onChange={e => setZoom(parseInt(e.target.value))} className="w-24 accent-bp" />
          </div>
        </div>
        <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <button onClick={()=>setMode('assemblies')} className={`px-4 py-2 text-sm font-medium transition-colors ${mode==='assemblies'?'bg-bp text-white':'text-gray-600 hover:bg-gray-50'}`}>Sub-Assemblies</button>
          <button onClick={()=>setMode('sits')} className={`px-4 py-2 text-sm font-medium transition-colors ${mode==='sits'?'bg-bp text-white':'text-gray-600 hover:bg-gray-50'}`}>SITs</button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="gantt-grid min-w-max relative">
          {/* Background Hover Columns */}
          <div className="absolute inset-0 left-[250px] flex z-0 pointer-events-none mt-[46px]">
            {dateColumns.map((d, i) => (
              <div key={i} style={{ flex: `0 0 ${zoom}px`, minWidth: `${zoom}px` }} className="border-r border-gray-100 pointer-events-auto hover:bg-gray-300/40 transition-colors h-full cursor-crosshair"></div>
            ))}
          </div>

          {/* Header Row */}
          <div className="gantt-sidebar-cell font-bold bg-gray-100 text-gray-700 flex flex-col justify-end pb-2 sticky top-0" style={{ zIndex: 30 }}>Task / Item Name</div>
          <div className="flex flex-col sticky top-0 bg-gray-50 border-b border-gray-200" style={{ zIndex: 25 }}>
            {/* Months Row */}
            <div className="flex border-b border-gray-200">
              {months.map((m, i) => (
                <div key={i} style={{ flex: `0 0 ${m.count * zoom}px`, minWidth: `${m.count * zoom}px` }} className="text-center text-xs font-bold text-gray-600 py-1 border-r border-gray-200 truncate">
                  {m.label}
                </div>
              ))}
            </div>
            {/* Days Row */}
            <div className="flex">
              {dateColumns.map((d, i) => (
                <div key={i} style={{ flex: `0 0 ${zoom}px`, minWidth: `${zoom}px` }} className={`gantt-day-col hover:bg-gray-200 overflow-hidden ${d.getTime() === today.getTime() ? 'bg-blue-50 font-bold text-blue-800' : ''}`}>
                  {d.getDate()}
                </div>
              ))}
            </div>
          </div>

          {/* Rows for Assemblies */}
          {mode === 'assemblies' && data.subAssemblies.map(assm => {
            const isExpanded = expandedGroups[assm.id] !== false; // default true
            
            // Calculate group span
            let minIdx = 9999, maxIdx = -1;
            (assm.tasks || []).forEach(t => {
              const s = getColIndex(t.startDate);
              const e = getColIndex(t.dueDate);
              if(s !== -1 && s < minIdx) minIdx = s;
              if(e !== -1 && e > maxIdx) maxIdx = e;
              if(e !== -1 && e < minIdx) minIdx = e; // safeguard
            });
            const validGroup = minIdx !== 9999 && maxIdx !== -1;

            return (
              <React.Fragment key={assm.id}>
                {/* Group Row */}
                <div className="gantt-sidebar-cell bg-gray-50 cursor-pointer hover:bg-gray-100 border-t border-gray-300 pointer-events-auto" onClick={() => toggleGroup(assm.id)}>
                  <div className="font-bold text-gray-800 truncate flex items-center gap-1">
                    <Icon name={isExpanded ? "chevronDown" : "chevronRight"} className="w-4 h-4 text-gray-500" />
                    {assm.name}
                  </div>
                </div>
                <div className="gantt-row bg-gray-50 border-t border-gray-300 pointer-events-none relative z-10">
                  {validGroup && (
                    <div className="gantt-task-bar bg-gray-400 opacity-80 pointer-events-auto" title="Overall Assembly Duration" style={{
                      left: `${minIdx * zoom + 4}px`,
                      width: `${(maxIdx - minIdx + 1) * zoom - 8}px`
                    }}>
                      {assm.name} (Overall)
                    </div>
                  )}
                  {/* Current Day Line */}
                  <div className="absolute top-0 bottom-0 w-0.5 bg-blue-400 opacity-50 z-0" style={{left: `${getColIndex(today.toISOString()) * zoom + (zoom/2)}px`}}></div>
                </div>

                  {/* Task Rows */}
                  {isExpanded && (assm.tasks || []).map(task => {
                    const sIdx = getColIndex(task.startDate);
                    const eIdx = getColIndex(task.dueDate);
                    const validTask = sIdx !== -1 && eIdx !== -1;
                    const width = validTask ? Math.max(1, eIdx - sIdx + 1) : 0;

                    return (
                      <React.Fragment key={task.id}>
                        <div className="gantt-sidebar-cell pl-8 text-gray-600 text-xs pointer-events-auto">↳ {task.name}</div>
                        <div className="gantt-row pointer-events-none relative z-10">
                          {validTask && (
                            <div className={`gantt-task-bar ${getTaskColor(task.status, task.dueDate)} shadow-sm border border-black/10 pointer-events-auto`} title={`From: ${task.startDate || 'N/A'}\nTo: ${task.dueDate || 'N/A'}`} style={{
                              left: `${sIdx * zoom + 4}px`,
                              width: `${width * zoom - 8}px`
                            }}>
                              {task.name}
                            </div>
                          )}
                          <div className="absolute top-0 bottom-0 w-px bg-blue-400 opacity-20 z-0" style={{left: `${getColIndex(today.toISOString()) * zoom + (zoom/2)}px`}}></div>
                        </div>
                      </React.Fragment>
                    )
                  })}
              </React.Fragment>
            )
          })}

          {/* Rows for SITs */}
          {mode === 'sits' && data.sits.map(sit => {
            const sIdx = getColIndex(sit.startDate);
            const eIdx = getColIndex(sit.dueDate);
            const validTask = sIdx !== -1 && eIdx !== -1;
            const width = validTask ? Math.max(1, eIdx - sIdx + 1) : 0;
            const isExpanded = expandedGroups[sit.id] !== false;

            return (
              <React.Fragment key={sit.id}>
                <div className="gantt-sidebar-cell bg-gray-50 cursor-pointer hover:bg-gray-100 border-t border-gray-300 pointer-events-auto" onClick={() => toggleGroup(sit.id)}>
                  <div className="font-bold text-gray-800 truncate flex items-center gap-1">
                    {(sit.tasks && sit.tasks.length > 0) && <Icon name={isExpanded ? "chevronDown" : "chevronRight"} className="w-4 h-4 text-gray-500" />}
                    {sit.shortDesc}
                  </div>
                </div>
                <div className="gantt-row pointer-events-none relative z-10">
                  {validTask && (
                    <div className={`gantt-task-bar ${getTaskColor(sit.status, sit.dueDate)} pointer-events-auto`} title={`From: ${sit.startDate || 'N/A'}\nTo: ${sit.dueDate || 'N/A'}`} style={{
                      left: `${sIdx * zoom + 4}px`,
                      width: `${width * zoom - 8}px`
                    }}>
                      {sit.shortDesc}
                    </div>
                  )}
                  <div className="absolute top-0 bottom-0 w-px bg-blue-400 opacity-20 z-0" style={{left: `${getColIndex(today.toISOString()) * zoom + (zoom/2)}px`}}></div>
                </div>
                {isExpanded && sit.tasks && sit.tasks.map(task => {
                  const tsIdx = getColIndex(task.startDate);
                  const teIdx = getColIndex(task.dueDate);
                  const validT = tsIdx !== -1 && teIdx !== -1;
                  const tWidth = validT ? Math.max(1, teIdx - tsIdx + 1) : 0;

                  return (
                    <React.Fragment key={task.id}>
                      <div className="gantt-sidebar-cell pl-8 text-gray-600 text-xs pointer-events-auto">↳ {task.name}</div>
                      <div className="gantt-row pointer-events-none relative z-10">
                        {validT && (
                          <div className={`gantt-task-bar ${getTaskColor(task.status, task.dueDate)} shadow-sm border border-black/10 pointer-events-auto`} title={`From: ${task.startDate || 'N/A'}\nTo: ${task.dueDate || 'N/A'}`} style={{
                            left: `${tsIdx * zoom + 4}px`,
                            width: `${tWidth * zoom - 8}px`
                          }}>
                            {task.name}
                          </div>
                        )}
                        <div className="absolute top-0 bottom-0 w-px bg-blue-400 opacity-20 z-0" style={{left: `${getColIndex(today.toISOString()) * zoom + (zoom/2)}px`}}></div>
                      </div>
                    </React.Fragment>
                  )
                })}
              </React.Fragment>
            )
          })}

          {/* Empty State */}
          {((mode === 'assemblies' && data.subAssemblies.length === 0) || (mode === 'sits' && data.sits.length === 0)) && (
            <div className="col-span-2 text-center py-12 text-gray-500 font-medium bg-white">
              No {mode} data to display on the timeline.
            </div>
          )}
        </div>
      </div>
      
      <div className="bg-gray-50 p-3 border-t border-gray-200 text-xs flex justify-center gap-6">
        <span className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded"></div> Planned</span>
        <span className="flex items-center gap-2"><div className="w-3 h-3 bg-red-500 rounded"></div> Overdue</span>
        <span className="flex items-center gap-2"><div className="w-3 h-3 bg-bp rounded"></div> Completed</span>
        <span className="flex items-center gap-2"><div className="w-3 h-3 bg-gray-400 rounded"></div> Group Title</span>
      </div>
    </div>
  );
}
