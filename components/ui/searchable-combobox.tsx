"use client"

import * as React from "react"
import { useState, useRef, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Check, ChevronsUpDown, X, PlusCircle } from "lucide-react"

export interface ComboboxOption {
  value: string
  label?: string
  tag?: string
}

interface SearchableComboboxProps {
  id: string
  options: (string | ComboboxOption)[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  allowCustom?: boolean
  otherOptionLabel?: string
  disabled?: boolean
  className?: string
}

export function SearchableCombobox({
  id,
  options,
  value,
  onChange,
  placeholder = "Search or select from list...",
  allowCustom = true,
  otherOptionLabel = "Other (Type custom name)",
  disabled = false,
  className = "",
}: SearchableComboboxProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState(value || "")
  const containerRef = useRef<HTMLDivElement>(null)

  // Normalize options to ComboboxOption objects
  const normalizedOptions: ComboboxOption[] = React.useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { value: opt, label: opt }
      }
      return {
        value: opt.value,
        label: opt.label || opt.value,
        tag: opt.tag,
      }
    })
  }, [options])

  // Sync external value with internal search text when value changes
  useEffect(() => {
    setSearchQuery(value || "")
  }, [value])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Filter options based on user query
  const filteredOptions = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return normalizedOptions

    const tokens = q.split(/\s+/).filter(Boolean)
    return normalizedOptions.filter((opt) => {
      const target = `${opt.label} ${opt.tag || ""}`.toLowerCase()
      return tokens.every((tok) => target.includes(tok))
    })
  }, [normalizedOptions, searchQuery])

  const handleSelectOption = (selectedValue: string) => {
    onChange(selectedValue)
    setSearchQuery(selectedValue)
    setIsOpen(false)
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange("")
    setSearchQuery("")
  }

  const isExactMatch = normalizedOptions.some(
    (opt) => opt.value.toLowerCase() === searchQuery.toLowerCase().trim()
  )

  const showCustomOption =
    allowCustom &&
    searchQuery.trim().length > 0 &&
    !isExactMatch &&
    searchQuery.trim().toLowerCase() !== "other"

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative">
        <Input
          id={id}
          type="text"
          value={searchQuery}
          onChange={(e) => {
            const val = e.target.value
            setSearchQuery(val)
            onChange(val)
            setIsOpen(true)
          }}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          className="pr-16 text-sm"
          autoComplete="off"
        />

        <div className="absolute right-2 top-2.5 flex items-center gap-1 text-gray-400">
          {searchQuery && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              title="Clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => !disabled && setIsOpen((prev) => !prev)}
            className="p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
          >
            <ChevronsUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-gray-200 bg-white shadow-xl">
          {/* Quick Custom Input Option if typed query is not an exact match */}
          {showCustomOption && (
            <div
              onClick={() => handleSelectOption(searchQuery.trim())}
              className="flex items-center gap-2 px-3 py-2 text-sm text-blue-700 bg-blue-50/70 hover:bg-blue-100 cursor-pointer border-b border-blue-100 font-medium"
            >
              <PlusCircle className="h-4 w-4 shrink-0 text-blue-600" />
              <span>
                Use <strong className="font-semibold">&quot;{searchQuery.trim()}&quot;</strong>
              </span>
            </div>
          )}

          {filteredOptions.length > 0 ? (
            <div className="py-1">
              {filteredOptions.slice(0, 50).map((opt) => {
                const isSelected = value.toLowerCase() === opt.value.toLowerCase()

                return (
                  <div
                    key={opt.value}
                    onClick={() => handleSelectOption(opt.value)}
                    className={`flex items-center justify-between px-3 py-2 text-sm cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-50 text-blue-900 font-medium"
                        : "text-gray-900 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="truncate">{opt.label}</span>
                      {opt.tag && (
                        <Badge
                          variant="secondary"
                          className={`text-[10px] px-1.5 py-0 shrink-0 ${
                            opt.tag.includes("Diploma") || opt.tag.includes("Polytechnic")
                              ? "bg-amber-100 text-amber-800 border-amber-200"
                              : opt.tag.includes("University")
                              ? "bg-blue-100 text-blue-800 border-blue-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {opt.tag}
                        </Badge>
                      )}
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-blue-600 shrink-0" />}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="px-3 py-3 text-center text-xs text-gray-500">
              No matching records found
            </div>
          )}

          {/* Always provide fallback "Other" button */}
          <div
            onClick={() => handleSelectOption("Other")}
            className="border-t border-gray-100 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 cursor-pointer font-medium flex items-center justify-between"
          >
            <span>{otherOptionLabel}</span>
            {value === "Other" && <Check className="h-4 w-4 text-blue-600" />}
          </div>
        </div>
      )}
    </div>
  )
}
