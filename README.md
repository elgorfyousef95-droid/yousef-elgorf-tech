# YOUSEF ELGORF — Learning Platform

A modular Arabic-first technology learning platform for programming, cybersecurity and digital skills.

## Structure
- `index.html`: app entry, fixed 7-second intro and root view.
- `assets/joker.svg`: original cinematic joker-inspired artwork.
- `styles.css`: responsive design system and page-specific layouts.
- `js/supabase.js`: Supabase browser client using a publishable key only.
- `js/router.js`: independent hash routes.
- `js/pages.js`: independent page views and reusable shell.
- `js/app.js`: authentication, data loading, navigation, lesson progress and exam UI.
- `supabase/functions/exam-engine`: server-side exam delivery and grading.\n- `supabase/functions/messaging`: authenticated conversation creation and message sending.\n- `supabase/functions/learning-progress`: secure lesson completion and XP awards.

## Backend
Dedicated Supabase project: `ejmraawueuvfjiwoxmgm` (Frankfurt).
The public browser key is a publishable key. Never place service-role keys in browser code.

## Current implementation
- Email/password sign-up and sign-in through Supabase Auth.
- Profile records linked to auth users.
- Separate routes for academies, courses, labs, exams, challenges, leaderboard, library, certificates, messages, notifications, profile and settings.
- Course and academy catalog reads from published database rows.
- Lesson completion saved to the database and awards XP only once per lesson through a server-side function.
- Exam delivery and grading are handled by a server-side Edge Function so answer keys are not sent to the browser.
- Interactive HTML practice runs in a sandboxed iframe.

## Important
A route existing does not mean its content module is fully released. Live competitions, certificate issuance/verification, subscription-code redemption, video hosting and advanced isolated cybersecurity labs still require their dedicated backend workflows and content. Do not add arbitrary executable code to the app server.\n\n## Auth configuration\nIn Supabase Dashboard → Authentication → URL Configuration, set the Site URL to `https://yousef-elgorf-tech.vercel.app` and add that exact URL to the Redirect URLs allow-list so email confirmation links return to the live app.

## Local preview
Serve this folder with any static web server. The Supabase project URL and publishable key are configured in `js/supabase.js`.
