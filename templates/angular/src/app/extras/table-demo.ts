// src/app/extras/table-demo.ts
import { Component } from '@angular/core'
import { UioDataTable, type TableColumn } from '@ui-organized/angular-table'

interface Project {
  id: string
  name: string
  status: string
  tasks: number
}

const PROJECTS: Project[] = [
  { id: '1', name: 'Website redesign', status: 'In progress', tasks: 12 },
  { id: '2', name: 'Mobile app', status: 'Planned', tasks: 30 },
  { id: '3', name: 'Billing migration', status: 'Done', tasks: 8 },
  { id: '4', name: 'Help center', status: 'In progress', tasks: 5 },
]

const COLUMNS: TableColumn<Project>[] = [
  { accessorKey: 'name', header: 'Project', meta: { primary: true } },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'tasks', header: 'Tasks', meta: { align: 'end' } },
]

@Component({
  selector: 'app-table-demo',
  imports: [UioDataTable],
  template: `
    <div
      uioDataTable
      label="Projects"
      [columns]="columns"
      [data]="projects"
      [getRowId]="rowId"
      selection="multiple"
    ></div>
  `,
})
export class TableDemo {
  protected readonly projects = PROJECTS
  protected readonly columns = COLUMNS
  protected readonly rowId = (row: Project) => row.id
}
