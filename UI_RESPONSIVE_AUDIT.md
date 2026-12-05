# UI RESPONSIVE AUDIT — JEE COMMAND CENTER 2027

## Target Viewports

- **Mobile (`360 × 800`, `390 × 844`)**:
  - `TopHeader` renders compact brand mark + single-row icon actions (`Planner`, `Lectures`, `Export`, `Settings`).
  - `BottomNav` (`md:hidden`) provides 5 primary tabs (`Home`, `Study`, `Chapters`, `Mocks`, `Insights`) with safe-area bottom padding.
  - Filter groups and form grids stack cleanly in 1 column on narrow screens (`grid-cols-1 sm:grid-cols-2 / sm:grid-cols-3`).
- **Tablet (`768 × 1024`) & Desktop (`1366 × 768`, `1920 × 1080`)**:
  - Collapsible `Sidebar` (`md:flex`) replaces `BottomNav` and exposes all 9 routes with active route indicator.
  - `DashboardPage` and `InsightsPage` expand into balanced 2-column grids (`lg:grid-cols-2`) and 6-column KPI strips (`lg:grid-cols-6`).
- **Browser Verification**: Audited live on `http://127.0.0.1:4180` across all 5 target viewports.
