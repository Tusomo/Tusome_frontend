# Tusome Design Guidelines

See `.gemini/skills/tusome-design/SKILL.md` for the authoritative agent skill rules.

## Summary of Non-Negotiable Rules
1. **Neutral Dashboard Canvas**: Never use green as a shouting full-page or sidebar background inside dashboards. Use crisp white/slate surfaces (`#F8FAFC` / `#FFFFFF` in light mode, `#1D2A35` / `#253442` in dark mode) with Tusome green (`#15B54D` / `#13502D`) and yellow (`#FFD926`) reserved strictly for accents, primary actions, progress indicators, and active states.
2. **Typography**: Pair handwritten `Neucha` (`font-display`) for greetings, page titles, and section headings with `Geist` (`font-sans`) for controls, labels, and tables.
3. **Standalone Crisp Icons**: Render icons directly in dark ink (`text-foreground`, `strokeWidth={1.75}`) with **no background fill boxes or tinted tiles**.
4. **W3Schools-Style Banners & Dot-Free Badges**: Never include leading status dots (`●`) inside status badges or use solid neon-green pills (`bg-primary text-primary-foreground`). Use dot-free, softly tinted `rounded-md` badges (`Badge` / `StatusBadge`) and clean neutral card page banners (`PageHeader` / `StudentPageHero`) with a vertical right-hand action divider when actions are present.
5. **No `Sparkles` Icon & No Emojis**: Never use `Sparkles` from `lucide-react` or any emoji anywhere in the UI.
6. **Loading States**: Use `AppLogoLoader` (centered Tusome graduation cap mark) for shell/route transitions and `DashboardSkeleton` for dashboard data fetching.
