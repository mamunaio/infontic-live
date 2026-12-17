(()=>{
const $=id=>document.getElementById(id);
const cases={
 all:['With preview off, what begins label two?',
 ['Choose after checking label two','Compare the first two cells','Open the original merge document. Turn off Preview Results and look immediately before the name in the second label.','Choose the closest match above.'],
 ['A name field without Next Record','The second cell is not advancing','Keep the first label free of Next Record. On a copy of a uniform merge, choose Update Labels.','Confirm that labels two and three each start with one Next Record.'],
 ['Plain text, even with preview off','Check for fixed text or a finished file','Reopen the connected template. In the first cell, replace typed addresses with Insert Merge Field entries. For an ordinary labels table, start a Labels mail merge first.','Toggle Preview Results. The fields should switch between placeholders and recipient data.'],
 ['One Next Record and address fields','Check the selected data first','Inspect the first three entries in Edit Recipient List. Confirm that they are distinct and that the fields refer to the intended columns.','Try the three-recipient workbook below on a copy to separate source errors from layout errors.']],
 some:['Do the repeated entries match the recipient list?',
 ['I have not compared them yet','Trace the first duplicate','Compare each of the first few merged names with Edit Recipient List in the same order.','Identify the first position where the two sequences differ.'],
 ['Yes, the same rows appear in the source','Review possible source duplicates','Compare the full name and apartment number as well as the street. Keep a backup before excluding confirmed duplicates.','Check that the selected count matches the intended number of mailings.'],
 ['No, the source rows are distinct','Inspect the first unexpected repeat','With preview off, compare the repeated cell with its neighbor. Look for a missing rule or copied literal text.','Confirm the sequence immediately before and after that cell in the finished merge.']],
 skip:['Where does the sequence break?',
 ['I need to find the first missing name','Locate the first mismatch','List the first three selected names in order and compare them with the finished document, starting at label one.','Check whether the first name, alternating names or just a few are missing.'],
 ['The first name is missing','Check the starting recipient','Return the preview to record one. Check selection filters and remove any Next Record before the first name.','Compare the first label with the first selected row.'],
 ['Every other name is missing','Check for double advances','Look for two Next Record rules, including one at the end of the previous label. Keep just one advance between recipients.','Run the three-name test. Alex should be second.'],
 ['A few names disappear','Check selection and merge range','Check filters, unchecked rows and any conditional rules. In Edit Individual Documents, choose All for the selected list.','Compare the rows around the first missing name.']],
 mixed:['What does the street line contain with preview off?',
 ['I have not checked the street yet','Inspect one entire address','Turn Preview Results off in the original merge document. Look below the name for typed street text, a Street field or an Address Block.','Choose the matching option above to isolate the problem.'],
 ['The same typed street','Replace fixed address text','Insert the Street field from your connected list. For a uniform sheet, update all labels from the corrected first label.','Preview recipients with different streets.'],
 ['A field or an Address Block','Check field mapping and rule position','Check the source column or Match Fields for Address Block. Keep Next Record before the entire address, never between the name and street.','Verify that each street belongs to the person above it.']],
 paper:['What does Edit Individual Documents show?',
 ['I have only checked the preview','Inspect the complete output','Choose Finish & Merge → Edit Individual Documents → All. Check the last label on page one and the first on page two.','Select the result above before printing again.'],
 ['The finished file is correct','Check print settings','Print the finished file once. Select one copy, the intended pages and one page per sheet. Check the printer queue for duplicate jobs.','Test two pages on plain paper and compare the first name on each.'],
 ['The finished file repeats page one','Check the merge template','Look for a copied sheet in the original document. Test a new merge from one label grid and select All at the finish step.','Check that page two starts with the next selected recipient.']],
 disabled:['Which document is open?',
 ['I am not sure','Identify the working document','Check whether Edit Recipient List opens the source data. A saved output file with ordinary text may look identical to a preview.','Look for the file you used to connect the workbook.'],
 ['A regular label table or finished output','Open a connected merge','Return to your original merge or start a new Labels mail merge in desktop Word. Connect it through Select Recipients.','Insert a name field in the first cell and check Preview Results again.'],
 ['The original mail merge','Check the list connection','Confirm that the workbook is available, reconnect the correct worksheet and insert at least one merge field.','Verify that Edit Recipient List shows the intended rows.']]
};
function answer(){
 const [,cause,action,check]=cases[$('symptom').value][$('detail').selectedIndex+1];
 $('cause').textContent=cause;$('action').textContent=action;$('check').textContent='Verify · '+check;
}
function choose(){
 const [q,...choices]=cases[$('symptom').value];
 $('question').textContent='2. '+q;
 $('detail').replaceChildren(...choices.map(([name],i)=>new Option(name,i)));answer();
}
$('symptom').onchange=choose;$('detail').onchange=answer;
const names=['Jordan','Alex','Taylor'];
const rules=names.map((_,i)=>{
 const group=document.createElement('label');
 group.innerHTML='Label '+(i+1)+'<select aria-label="Next Record count for label '+(i+1)+'"><option value="0">0 rules</option><option value="1">1 rule</option><option value="2">2 rules</option></select><strong></strong>';
 $('simulation').append(group);
 const select=group.querySelector('select');select.onchange=simulate;return select;
});
function simulate(){
 let index=0;
 const results=rules.map(r=>{
  index+=Number(r.value);
  const value=names[index]||'Blank';
  r.nextElementSibling.textContent=value;
  return value;
 });
 $('sequence').textContent=results.join(' → ')+(results.join()===names.join()?' · One label per recipient.':index>=names.length?' · No record remains for the blank cells.':' · Compare with Jordan → Alex → Taylor.');
}
function set(values){rules.forEach((r,i)=>r.value=values[i]);simulate()}
$('repeat').onclick=()=>set([0,0,0]);$('skip').onclick=()=>set([0,2,1]);$('correct').onclick=()=>set([0,1,1]);
$('restart').onclick=()=>{$('symptom').value='all';choose();set([0,0,0])};
choose();set([0,0,0]);
})();
