Design and implement ONLY the navigation bar for the PM Internship Scheme landing page.

Use the attached reference design as the visual direction. The navbar should look like a polished, modern Indian government-backed digital platform — professional, trustworthy, minimal, and premium.

### 1. Design Direction

Create a horizontal navbar with:
- White / slightly translucent background.
- Subtle glassmorphism effect.
- Soft bottom border or very light shadow.
- Rounded outer container with approximately 14–18px radius.
- Clean spacing and alignment.
- Premium typography.
- Blue as the primary accent color.
- Smooth hover transitions.

The navbar should feel similar to a modern SaaS platform, not a generic government portal.

### 2. Navbar Structure

**LEFT — Brand Identity**

- Blue rounded-square logo containing `PM`.
- Brand name: `PM Internship Scheme`.
- Small subtitle below: `AI-Powered Recommendations`.

Keep the logo and brand text vertically aligned.

**CENTER — Navigation Links**

Include these links:

1. Home
2. About Scheme
3. Opportunities
4. Success Stories
5. FAQ
6. Support

Requirements:
- Home is active by default.
- Active link uses the primary blue accent.
- Use a subtle animated underline or React Bits-inspired hover interaction.
- Smooth transitions between active and inactive states.
- Links should navigate to their corresponding page sections or existing routes.
- Do not create unnecessary pages or placeholder routes.

**RIGHT — Actions**

Include:

1. Language selector — English with a globe icon.
2. Student Login — with a user icon.
3. Admin Portal — prominent blue button with a shield/settings-style icon.

Admin Portal should be visually distinct from Student Login.

### 3. Admin Login Behavior

The Admin Portal must navigate to the existing admin authentication route.

Important:
- Do not create a separate authentication system.
- Do not expose admin registration publicly.
- Do not change existing authentication logic.
- Preserve the existing role-based access control.
- Verify the actual admin login route before connecting the button.

### 4. Interactions

Implement:
- Smooth hover effects.
- Animated active navigation indicator.
- Clickable language dropdown.
- Responsive mobile navigation menu.
- Mobile menu toggle with a clean animation.
- Proper keyboard navigation.
- Visible focus states.
- Appropriate ARIA labels.

On smaller screens:
- Keep the logo visible.
- Replace desktop navigation links with a menu button.
- Keep login/admin actions accessible inside the mobile menu.
- Prevent horizontal overflow.

### 5. React Bits / Aura Design Guidance

Use React Bits components or animation patterns only where they genuinely improve the experience.

Preferred:
- Animated navigation indicator.
- Subtle hover transitions.
- Smooth mobile menu animation.
- Minimal interactive effects.

Avoid:
- Excessive gradients.
- Floating particles.
- Unnecessary glowing effects.
- Heavy animations.
- Overcomplicated glassmorphism.
- Generic AI-generated icons.
- Large navbar height.

Use Lucide icons if the project already uses them.

### 6. Technical Requirements

Before implementation:
- Inspect the existing project structure.
- Identify the current navbar component.
- Identify existing routes and authentication entry points.
- Reuse existing components, styling conventions and design tokens.

Implement the navbar as a reusable component.

Do not:
- Modify the hero section.
- Modify other landing page sections.
- Change authentication or backend logic.
- Introduce unnecessary dependencies.
- Replace the existing project architecture.

### 7. Final Quality Check

Verify:
- Desktop layout at 1440px and 1280px.
- Tablet layout.
- Mobile layout at 375px and 390px.
- No overlapping elements.
- All navigation links work.
- Student Login opens the correct existing route.
- Admin Portal opens the correct existing admin login route.
- Language dropdown opens and closes correctly.
- Mobile menu works.
- No console errors.

Implement the actual component, run the available checks, and report the files changed and test results.

**Design goal:** A clean, premium, trustworthy navigation bar that looks like it belongs to a national-level internship discovery platform.