'use client'
// shadcn/ui Tabs (Radix), styled with the existing site's CSS instead of Tailwind.
import * as Primitive from '@radix-ui/react-tabs'
export function Tabs(props) { return <Primitive.Root data-slot="tabs" {...props} /> }
export function TabsList(props) { return <Primitive.List data-slot="tabs-list" {...props} /> }
export function TabsTrigger(props) { return <Primitive.Trigger data-slot="tabs-trigger" {...props} /> }
export function TabsContent(props) { return <Primitive.Content data-slot="tabs-content" {...props} /> }
