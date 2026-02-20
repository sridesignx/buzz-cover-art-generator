# Cover Art Generator

## Overview
The Cover Art Generator is a full-stack web application that enables users to create AI-powered event cover images. It supports various visual styles (photographic, gradient, solid color) with live title overlay and extensive customization options for colors, gradients, and styling. A key feature is the ability to generate and download high-quality 1:1 aspect ratio images. The application further enhances covers with AI-powered animation capabilities using Runway Gen-4, transforming static images into smooth, loopable motion graphics optimized for album covers.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React hooks with TanStack Query for server state
- **UI Framework**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens
- **Build Tool**: Vite for fast development and optimized builds
- **UI/UX Decisions**:
    - High contrast color philosophy for solid color presets (lightness, saturation, temperature contrast).
    - Curated font system with 8 fonts loaded dynamically from Google Fonts.
    - Responsive hero section layout with a 2-column desktop grid and horizontal scrolling for mobile.
    - Dynamic Safari iOS status bar color update to match app background.
    - Inline title editing via a `contentEditable` overlay on the cover preview.
    - Layout templates with 6 preset text arrangements (Top Left, Top Right, Bottom Left, Bottom Right, Centered, Diagonal).

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Neon serverless adapter
- **ORM**: Drizzle ORM for type-safe database operations
- **AI Integration**: OpenAI API (DALL-E 3) for image generation, Runway Gen-4 for video animation.

### Key Features & Technical Implementations
- **Database Schema**: `Users` and `Cover Images` tables with metadata storage, defined in `shared/schema.ts` with Zod validation.
- **API Endpoints**:
    - `POST /api/generate-cover`: Generates AI images based on style preferences.
    - `POST /api/analyze-animation`: Uses GPT-4 Vision to analyze cover images and generate animation instructions for user review.
    - `POST /api/animate-cover`: Generates smooth, loopable 5-second videos using Runway Gen-4 based on custom or AI-generated instructions.
    - `POST /api/remove-text`: Detects and removes text from uploaded images using GPT-4 Vision.
- **Frontend Components**:
    - `CoverPreview`: Canvas-based renderer with live title overlay, inline editing, and video playback.
    - `VisualStyleSelector`: Interface for selecting visual styles and upload options.
    - `SettingsPanel`: Customization options for colors, effects, and font selection.
    - `ImageThumbnails`: Displays original and text-removed versions of images.
- **AI Integration**:
    - **DALL-E 3**: For high-quality image generation.
    - **GPT-4 Vision**: For image analysis (text detection, animation instruction generation).
    - **Runway Gen-4**: For video generation, employing an intermediate prompt technique derived from visual element analysis to create structured animation instructions.
- **Data Flow for Static Covers**: User input -> client request to `/api/generate-cover` -> server calls OpenAI API -> metadata stored in PostgreSQL -> frontend renders with live title -> user downloads PNG.
- **Data Flow for Animation (Two-Step with User Review)**: User initiates -> frontend calls `/api/analyze-animation` -> GPT-4 Vision generates instructions -> user reviews/edits instructions -> user confirms -> image + instructions sent to `/api/animate-cover` (Runway Gen-4) -> backend polls for completion -> frontend displays looping video -> user downloads MP4.
- **Deployment**: Production build uses `vite build` for frontend and `esbuild` for backend, deployed on Replit autoscale with PostgreSQL 16 module.

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL connection
- **drizzle-orm**: Type-safe database operations
- **openai**: Official OpenAI SDK (DALL-E, GPT-4 Vision)
- **@runwayml/sdk**: Official Runway SDK (Gen-4 video generation)
- **@tanstack/react-query**: Server state management

### UI Dependencies
- **@radix-ui/***: Headless UI primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **lucide-react**: Icon library

### Development Dependencies
- **vite**: Build tool and development server
- **tsx**: TypeScript execution
- **esbuild**: Production bundling for server code