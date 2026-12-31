"""Small engraved spot illustrations. Everything uses the part's ink and paper."""
def spot(part):
    def hatch(element):
        return element.replace('fill="white"', f'fill="url(#h{part})"')
    if part == 'I':
        # A filament lamp with screw thread, foil, stem and coiled filament.
        bulb = 'M44 81C42 61 26 59 26 38a34 34 0 1 1 68 0c0 21-16 23-18 43Z'
        ribs = ''.join(f'<path d="M45 {y}l29-4q5 2 1 5l-29 4q-5-1-1-5Z"/>' for y in (85,91,97))
        art = f"""
        <g transform="rotate(29 60 61)">
        <path d="{bulb}"/>
        <path d="M65 7C95 12 98 43 81 59Q74 68 74 78H54C75 55 105 30 65 7Z" stroke="none" fill="white"/>
        <path d="M35 44Q30 22 50 13M37 49l3 5M65 9Q88 14 89 36M46 76h27M52 75v-7l3-6-7-28 7 10 5-11 5 11 7-10-7 28 3 6v7M55 62h10m-8-3h6m-6 16v-7h6v7" stroke-width="1.5"/>
        <path d="M46 81v18l10 10h9l10-10V81Z" fill="white"/>{ribs}
        <path d="M55 109h10l-2 3h-6Z" fill="currentColor"/>
        <path d="M16 31l-9-2m10 16-13 3m19 10-9 6M102 31l12-4m-11 18 10 1m-16 13 11 7"/>
        </g>"""
    elif part == 'II':
        pins = ''.join(f'<path d="M{x} {y}l-9 5v9l-4 3 5 3 4-3v-9l10-5Z"/>' for x,y in [(22+i*11,48+i*6.2) for i in range(6)])
        back = ''.join(f'<path d="M{x} {y}l9-5 5 3v10l-7 4"/>' for x,y in [(49+i*11,29+i*6.2) for i in range(6)])
        art=f"""{back}
        <path d="M17 39l30-18 68 38v16L84 94 17 55Z" fill="white"/>
        <path d="M17 39l30-18 68 38-31 19Z"/>
        <path d="M18 43l66 38v12m1-11 28-18M33 32c9 5 15 0 9-6M41 36l40 23-5 3-40-23Z" stroke-width="1.3"/>
        <ellipse cx="86" cy="67" rx="5" ry="2.7" fill="currentColor"/>
        {pins}
        <path d="M5 81l24 14-8 5v8m93-20-18 11v10m-56-6 12 7" stroke-width="1.4"/>
        <circle cx="21" cy="111" r="2.5"/><circle cx="96" cy="112" r="2.5"/>
        """
    elif part == 'III':
        ticks = ''.join(f'<path d="M58 43v4" transform="rotate({a} 58 64)"/>' for a in range(0,360,24))
        art = f"""
        <g transform="rotate(14 60 60)">
        <rect x="28" y="9" width="61" height="99" rx="6" fill="white"/>
        <rect x="31" y="9" width="58" height="96" rx="6"/>
        <rect x="35" y="13" width="50" height="88" rx="3"/>
        <rect x="40" y="19" width="40" height="18" rx="1"/>
        <text x="60" y="33" fill="currentColor" stroke="none" font-family="monospace" text-anchor="middle" font-weight="bold" font-size="13">3.30</text>
        {ticks}<circle cx="58" cy="64" r="14" fill="white"/>
        <rect x="54" y="51" width="8" height="26" rx="2" transform="rotate(38 58 64)"/>
        <circle cx="45" cy="93" r="4"/><circle cx="59" cy="93" r="4"/><circle cx="73" cy="93" r="4"/>
        <path d="M59 93c2 35-41 31-41 1v-9M73 93c1 30 34 29 30 2V73"/>
        <path d="M17 25v18m-4 13 4-12 5 12v29h-9Zm-3 0h15M103 14v18m-4 13 4-13 4 13v28h-8Zm-3 0h14" />
        </g>"""
    elif part == 'IV':
        art = """
        <g transform="rotate(12 60 60)">
        <rect x="13" y="26" width="92" height="66" rx="7" fill="white"/>
        <rect x="20" y="33" width="78" height="51" rx="3" fill="var(--surface)"/>
        <path d="M24 65h13V47h15v25h14V43h13v22h14M36 97h46M59 92v11M41 103h36"/>
        <circle cx="90" cy="88" r="1"/></g>"""
    elif part == 'V':
        holes=''.join(f'<circle cx="{x}" cy="{y}" r="2.5"/>' for x in (22,95) for y in range(29,96,11))
        art = f"""
        <g transform="rotate(-18 60 60)">
        <rect x="14" y="20" width="90" height="83" rx="6"/>
        <rect x="45" y="47" width="27" height="27" rx="2" fill="white"/>
        <path d="M25 29h16l12 12v6m9 0V36l7-7h23M25 40h10l10 14M25 62h20m-20 33h9l19-21m9 0v10l11 11h19M72 66l18 18h2M72 57h20M72 51l15-11h5"/>{holes}</g>"""
    else:
        art = """
        <path d="M51 70l-21 7-9 19h14l9-11 15-2m6 8 15 19h21l-1-7-12-3-9-18" fill="white"/>
        <path d="M36 52l54-5 9 17-8 25-9 6-38-8-12-22Z" fill="white"/>
        <path d="M35 53l43 6 5 34-43-8-7-19Z"/>
        <path d="M42 63l24 3v10l-24-3Zm4 1v9m6-8v9m6-8v9M55 85l-3 14 9 10-5 5-30-2 4-9 13-3-6-13Z"/>
        <circle cx="46" cy="84" r="10" fill="white"/><circle cx="46" cy="84" r="5"/>
        <path d="M76 66l12 5 15-12 4 6-16 17-18-5Z"/>
        <circle cx="77" cy="71" r="7"/><circle cx="77" cy="71" r="3"/>
        <path d="M40 19l-8-9m44 10 9-12m-24 8V4"/>
        <path d="M13 32 28 15l46 3 16 11-1 18-13 9-56-5Z" fill="white"/>
        <path d="M14 30l12-14 47 3 5 10-8 26-51-4Z"/>
        <rect x="14" y="25" width="54" height="25" rx="8" transform="rotate(5 43 37)" fill="white"/>
        <circle cx="28" cy="36" r="9"/><circle cx="28" cy="36" r="5" fill="currentColor"/>
        <circle cx="54" cy="38" r="9"/><circle cx="54" cy="38" r="5" fill="currentColor"/>
        <path d="M80 31l5-2m-6 8 6-2m-7 8 6-2M102 60l-1-9 5-2 2 7 6-4 3 4-10 10"/>
        """
    return f'''<svg viewBox="0 0 120 120" class="spot" aria-hidden="true">
    <defs><pattern id="h{part}" width="3.1" height="3.1" patternUnits="userSpaceOnUse" patternTransform="rotate(36)"><path d="M0 0V4" fill="none" stroke="currentColor" stroke-width="1.35"/></pattern></defs>
    <g stroke="currentColor" stroke-width="2.05" fill="var(--surface)" stroke-linecap="round" stroke-linejoin="round">{hatch(art)}</g></svg>'''
