<!-- src/extras/TableDemo.vue -->
<script setup lang="ts">
import { DataTable, type TableColumn } from '@ui-organized/vue-table'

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

const rowId = (row: Project) => row.id
</script>

<template>
  <DataTable
    label="Projects"
    :columns="COLUMNS"
    :data="PROJECTS"
    :get-row-id="rowId"
    selection="multiple"
  />
</template>
