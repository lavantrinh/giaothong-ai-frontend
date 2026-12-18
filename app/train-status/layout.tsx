import type { Metadata } from "next"
import { getRequestLocale } from "@/lib/request-locale"
import { createRouteMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  return createRouteMetadata("/train-status", await getRequestLocale())
}

export default function TrainStatusLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}