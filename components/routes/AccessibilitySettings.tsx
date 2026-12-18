"use client"

import { useI18n } from "@/lib/i18n"
import { useRouteCopy } from "@/lib/routeI18n"
import type { AccessibilityPreferences } from "@/lib/routes"

interface AccessibilitySettingsProps {
  value: AccessibilityPreferences
  onChange: (value: AccessibilityPreferences) => void
}

export function AccessibilitySettings({ value, onChange }: AccessibilitySettingsProps) {
  const { locale } = useI18n()
  const copy = useRouteCopy(locale)
  const options: Array<[keyof AccessibilityPreferences, string]> = [
    ["wheelchair", copy.wheelchair],
    ["stroller", copy.stroller],
    ["elderlyTraveler", copy.elderly],
    ["minimizeWalking", copy.minimizeWalking],
    ["avoidStairs", copy.avoidStairs],
    ["preferElevators", copy.preferElevators],
    ["preferEscalators", copy.preferEscalators],
    ["luggage", copy.luggage],
  ]

  return (
    <fieldset className="grid gap-2 border-t border-border pt-3 sm:col-span-2">
      <legend className="px-1 text-xs font-semibold">{copy.accessibilitySettings}</legend>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-4">
        {options.map(([key, label]) => (
          <label key={key} className="flex min-w-0 items-center gap-2 text-xs text-foreground">
            <input
              type="checkbox"
              checked={value[key]}
              onChange={(event) => onChange({ ...value, [key]: event.target.checked })}
              className="size-4 shrink-0 accent-blue-700"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}