
# Plan: Fix Sidebar Menu Item Visibility

## Problem

After changing the sidebar to a teal background with white text, the menu items are invisible unless hovered. This is because:

1. **CSS Variables are correct**: The sidebar uses `text-sidebar-foreground` (white) by default
2. **Component overrides break it**: The `getNavCls` function in `SupplierSidebar.tsx` applies:
   - Active: `bg-muted text-primary` → Light gray bg with teal text (invisible on teal)
   - Hover: `hover:bg-muted/50` → Semi-transparent light gray (hard to see on teal)

The same issue exists in `AdminSidebar.tsx` and `WarehouseSidebar.tsx`.

## Solution

Update the `getNavCls` functions in all three sidebar components to use sidebar-specific color classes that work with the teal background:

| State | Current Classes | New Classes |
|-------|-----------------|-------------|
| Default | (none - inherits) | Keep inheriting `text-sidebar-foreground` (white) |
| Active | `bg-muted text-primary` | `bg-sidebar-accent text-sidebar-accent-foreground` |
| Hover | `hover:bg-muted/50` | `hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground` |

## Files to Modify

### 1. `src/components/SupplierSidebar.tsx`

**Line 35-36** - Update `getNavCls` function:
```tsx
// Current:
const getNavCls = ({ isActive }: { isActive: boolean }) =>
  isActive ? "bg-muted text-primary font-medium" : "hover:bg-muted/50";

// New:
const getNavCls = ({ isActive }: { isActive: boolean }) =>
  isActive 
    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground";
```

**Line 147** - Update the Create Shipment button hover class:
```tsx
// Current:
className="hover:bg-muted/50"

// New:
className="text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
```

### 2. `src/components/AdminSidebar.tsx`

**Line 26-27** - Same `getNavCls` update:
```tsx
const getNavCls = ({ isActive }: { isActive: boolean }) =>
  isActive 
    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground";
```

### 3. `src/components/WarehouseSidebar.tsx`

**Line 37-38** - Same `getNavCls` update:
```tsx
const getNavCls = ({ isActive }: { isActive: boolean }) =>
  isActive 
    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground";
```

## How The Fix Works

The sidebar component uses these CSS variables (from `index.css`):

| Variable | Value | Purpose |
|----------|-------|---------|
| `--sidebar-background` | `170 73% 41%` | Teal background |
| `--sidebar-foreground` | `0 0% 100%` | White text (default) |
| `--sidebar-accent` | `170 73% 35%` | Darker teal (hover/active bg) |
| `--sidebar-accent-foreground` | `0 0% 100%` | White text (on accent) |

By using `text-sidebar-foreground` for default state and `bg-sidebar-accent` for hover/active, all menu items will be visible with proper contrast on the teal sidebar.

## Visual Result

| State | Before | After |
|-------|--------|-------|
| Default | Invisible (no color) | White text on teal |
| Hover | Light gray bg (low contrast) | Darker teal bg with white text |
| Active | Light gray bg + teal text (invisible) | Darker teal bg with white text + bold |

## Summary

This is a targeted fix to three files, updating the nav link styling to use sidebar-specific Tailwind classes that respect the teal color scheme. No CSS variable changes needed since those are already correctly configured.
