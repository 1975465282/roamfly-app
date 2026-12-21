export const HERO_RENDER = `<svg class="render-svg" viewBox="0 0 1120 520" role="img" aria-label="RoamFly 产品渲染：左侧搜索表单，右侧方案卡片、总价柱状图与实时高铁面板">
        <rect x="0.5" y="0.5" width="1119" height="519" rx="24" fill="var(--tile-bg)" stroke="var(--tile-hairline)"/>
        <circle cx="28" cy="26" r="5" fill="var(--tile-hairline)"/><circle cx="44" cy="26" r="5" fill="var(--tile-hairline)"/><circle cx="60" cy="26" r="5" fill="var(--tile-hairline)"/>
        <text x="560" y="31" text-anchor="middle" font-size="12" letter-spacing="1.4" fill="var(--tile-muted)">ROAMFLY / MISSION PLANNER</text>
        <line x1="0" y1="52" x2="1120" y2="52" stroke="var(--tile-hairline)"/>
        <rect x="28" y="72" width="312" height="420" rx="18" fill="var(--tile-surface)" stroke="var(--tile-hairline)"/>
        <text x="48" y="102" font-size="11" letter-spacing="1.2" fill="var(--tile-muted)">FROM</text>
        <rect x="48" y="112" width="272" height="42" rx="21" fill="var(--tile-bg)" stroke="var(--tile-hairline)"/>
        <text x="64" y="139" font-size="15" fill="var(--tile-ink)">SHA · 上海</text>
        <text x="48" y="180" font-size="11" letter-spacing="1.2" fill="var(--tile-muted)">TO</text>
        <rect x="48" y="190" width="272" height="42" rx="21" fill="var(--tile-bg)" stroke="var(--tile-hairline)"/>
        <text x="64" y="217" font-size="15" fill="var(--tile-ink)">PEK · 北京</text>
        <text x="48" y="258" font-size="11" letter-spacing="1.2" fill="var(--tile-muted)">DEPART</text>
        <text x="194" y="258" font-size="11" letter-spacing="1.2" fill="var(--tile-muted)">RETURN</text>
        <rect x="48" y="268" width="130" height="42" rx="21" fill="var(--tile-bg)" stroke="var(--tile-hairline)"/>
        <rect x="190" y="268" width="130" height="42" rx="21" fill="var(--tile-bg)" stroke="var(--tile-hairline)"/>
        <text x="62" y="295" font-size="14" fill="var(--tile-ink)">12月25日</text>
        <text x="204" y="295" font-size="14" fill="var(--tile-ink)">12月30日</text>
        <rect x="48" y="328" width="272" height="44" rx="22" fill="var(--tile-accent)"/>
        <text x="184" y="356" text-anchor="middle" font-size="13" font-weight="600" letter-spacing="1.4" fill="var(--tile-accent-ink)">SEARCH ROUTES</text>
        <text x="48" y="398" font-size="11" fill="var(--tile-muted)">示例运价 · 含机建燃油</text>
        <text x="48" y="416" font-size="11" fill="var(--tile-muted)">20 CITIES / 5 PLAYS / 03 PICKS</text>
        <line x1="62" y1="452" x2="306" y2="452" stroke="var(--tile-hairline)" stroke-dasharray="3 5"/>
        <circle cx="62" cy="452" r="4" fill="var(--tile-accent)"/><circle cx="306" cy="452" r="4" fill="var(--tile-accent)"/>
        <text x="62" y="476" font-size="10" fill="var(--tile-muted)">SHA</text><text x="306" y="476" text-anchor="end" font-size="10" fill="var(--tile-muted)">PEK</text>

        <text x="372" y="104" class="rt-display" font-size="34" letter-spacing="-0.28" fill="var(--tile-ink)">SHA ⇄ PEK</text>
        <text x="372" y="128" font-size="11" letter-spacing="1" fill="var(--tile-muted)">上海 → 北京 · 4 PLANS · SAMPLE FARES</text>

        <rect x="372" y="148" width="358" height="102" rx="16" fill="var(--tile-surface)" stroke="var(--tile-accent)" stroke-width="1.5"/>
        <text x="392" y="176" font-size="11" letter-spacing="1" fill="var(--tile-muted)">DIRECT</text>
        <text x="710" y="178" text-anchor="end" class="rt-display" font-size="24" fill="var(--tile-ink)">¥1,300</text>
        <text x="392" y="204" font-size="13" fill="var(--tile-ink)">直飞往返 · 上海 ⇄ 北京</text>
        <text x="392" y="232" font-size="10" fill="var(--tile-muted)">SHA → PEK → SHA · 2 FLIGHTS</text>

        <rect x="742" y="148" width="358" height="102" rx="16" fill="var(--tile-surface)" stroke="var(--tile-hairline)"/>
        <text x="762" y="176" font-size="11" letter-spacing="1" fill="var(--tile-muted)">BOOMERANG</text>
        <text x="1080" y="178" text-anchor="end" class="rt-display" font-size="24" fill="var(--tile-ink)">¥1,360</text>
        <text x="762" y="204" font-size="13" fill="var(--tile-ink)">回旋镖 · 玩北京，南京落地回上海</text>
        <text x="762" y="232" font-size="10" fill="var(--tile-muted)">SHA → PEK → NKG + 高铁</text>

        <rect x="372" y="262" width="358" height="102" rx="16" fill="var(--tile-surface)" stroke="var(--tile-hairline)"/>
        <text x="392" y="290" font-size="11" letter-spacing="1" fill="var(--tile-muted)">OPEN-JAW</text>
        <text x="710" y="292" text-anchor="end" class="rt-display" font-size="24" fill="var(--tile-ink)">¥1,430</text>
        <text x="392" y="318" font-size="13" fill="var(--tile-ink)">开口程 · 北京进，天津出</text>
        <text x="392" y="346" font-size="10" fill="var(--tile-muted)">SHA → PEK + 高铁 → TSN → SHA</text>

        <rect x="742" y="262" width="358" height="102" rx="16" fill="var(--tile-surface)" stroke="var(--tile-hairline)"/>
        <text x="762" y="290" font-size="11" letter-spacing="1" fill="var(--tile-muted)">STOPOVER</text>
        <text x="1080" y="292" text-anchor="end" class="rt-display" font-size="24" fill="var(--tile-ink)">¥2,120</text>
        <text x="762" y="318" font-size="13" fill="var(--tile-ink)">多玩一程 · 经停成都 2 晚</text>
        <text x="762" y="346" font-size="10" fill="var(--tile-muted)">SHA → CTU → PEK → SHA</text>

        <rect x="372" y="378" width="728" height="114" rx="16" fill="var(--tile-surface)" stroke="var(--tile-hairline)"/>
        <text x="392" y="400" font-size="10" letter-spacing="1" fill="var(--tile-muted)">TOTAL COST / PERSON · 示例数据</text>
        <line x1="392" y1="470" x2="1084" y2="470" stroke="var(--tile-hairline)"/>
        <rect x="424" y="432" width="44" height="38" rx="3" fill="var(--tile-accent)"/>
        <rect x="552" y="436" width="44" height="34" rx="3" fill="var(--tile-ink)"/>
        <rect x="680" y="440" width="44" height="30" rx="3" fill="var(--tile-muted)"/>
        <rect x="808" y="446" width="44" height="24" rx="3" fill="var(--tile-muted-2)"/>
        <text x="446" y="425" text-anchor="middle" font-size="10" font-weight="600" fill="var(--tile-ink)">¥1,300</text>
        <text x="574" y="429" text-anchor="middle" font-size="10" font-weight="600" fill="var(--tile-ink)">¥1,360</text>
        <text x="702" y="433" text-anchor="middle" font-size="10" font-weight="600" fill="var(--tile-ink)">¥1,430</text>
        <text x="830" y="439" text-anchor="middle" font-size="10" font-weight="600" fill="var(--tile-ink)">¥2,120</text>
        <text x="446" y="487" text-anchor="middle" font-size="9" fill="var(--tile-muted)">DIRECT</text>
        <text x="574" y="487" text-anchor="middle" font-size="9" fill="var(--tile-muted)">BOOMERANG</text>
        <text x="702" y="487" text-anchor="middle" font-size="9" fill="var(--tile-muted)">OPEN-JAW</text>
        <text x="830" y="487" text-anchor="middle" font-size="9" fill="var(--tile-muted)">STOPOVER</text>
      </svg>`
