const fs = require('fs');

const html = fs.readFileSync('../index.html', 'utf8');

const extractFunction = (name) => {
  const startStr = `function ${name}({ data, updateData }) {`;
  const ganttStr = `function GanttView({ data }) {`;
  
  const searchStr = name === 'GanttView' ? ganttStr : startStr;
  const startIdx = html.indexOf(searchStr);
  if(startIdx === -1) {
    console.log(`Not found: ${name}`);
    return null;
  }
  
  let open = 0;
  let endIdx = -1;
  for(let i = startIdx; i < html.length; i++) {
    if(html[i] === '{') open++;
    if(html[i] === '}') {
      open--;
      if(open === 0) {
        endIdx = i;
        break;
      }
    }
  }
  
  let code = html.substring(startIdx, endIdx + 1);
  return code;
};

const components = ['PeopleView', 'ToolsView', 'AssembliesView', 'SITsView', 'GanttView'];

components.forEach(c => {
  const code = extractFunction(c);
  if(code) {
    let finalCode = `import React, { useState } from 'react';\nimport { Icon } from './Icons';\n\nexport default ${code}\n`;
    fs.writeFileSync(`src/components/${c === 'PeopleView' ? 'WellDataView' : c}.jsx`, finalCode);
    console.log(`Extracted ${c}`);
  }
});
