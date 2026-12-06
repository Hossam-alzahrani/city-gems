# City Gems

**Live Demo:** [https://hossam-alzahrani.github.io/city-gems/](https://hossam-alzahrani.github.io/city-gems/)

A web application for discovering cultural landmarks, historical sites, beaches, museums, and local restaurants around the world, complete with rich descriptions, Wikimedia photography, and user-specific saved lists.

## Screenshots

### Home Page
![Home Page](./screenshots/home.png)

### Explore & Search Attractions
![Search Page](./screenshots/search.png)

### Attraction Details
![Place Details Page](./screenshots/details.png)

### Saved Places
![Saved Places Page](./screenshots/saved.png)

## Features

- **City & Category Search:** Search any city worldwide and filter attractions by search radius, maximum results, and category (Culture, Historical Places, Architecture, Religious Places, Mosques, Museums, Nature, Gardens & Parks, Beaches, Restaurants, Entertainment).
- **Rich Place Details:** View attraction descriptions, addresses, coordinates, and verified photography enriched from OpenTripMap, Wikipedia, Wikidata, Wikimedia Commons, and OpenStreetMap.
- **Authentication & User Profiles:** Register, log in, and update display names using Firebase Authentication.
- **Personal Saved Places:** Bookmark and remove favorite attractions persisted in `localStorage` per Firebase `user.uid`.
- **Responsive Design:** Mobile-friendly navigation and card layouts across desktop and mobile devices.

## Tech Stack

- **Frontend:** React, Vite, React Router
- **Authentication:** Firebase Authentication
- **APIs:** OpenTripMap API, Wikipedia API, Wikidata API, Wikimedia Commons API, OpenStreetMap API
- **Deployment:** GitHub Pages (via GitHub Actions)

## Installation & Build Instructions

### 1. Clone the repository

```bash
git clone https://github.com/Hossam-alzahrani/city-gems.git
cd city-gems
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Setup

To run the project locally, you need to set up your OpenTripMap API key:

1. **Create a `.env` file**
   In the root directory of the project (next to `package.json`), copy `.env.example` and rename the copy to `.env`:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell, run `Copy-Item .env.example .env` or create `.env` manually in VS Code.)*

2. **Replace the API key**
   Open `.env` and replace the placeholder with your own OpenTripMap API key from [https://dev.opentripmap.org/account/settings](https://dev.opentripmap.org/account/settings):
   ```env
   VITE_OPENTRIPMAP_API_KEY=your_actual_opentripmap_api_key
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

### 4. Build for production

```bash
npm run build
```

## Team Contributions

- **Rami Faisal Saleh:** Reusable `PlaceCard` component, per-user `localStorage` save/remove functionality, `SavedPlaces` page, `Home` landing page, additional search categories (`beaches` & `restaurants`), responsive UI styling across pages, GitHub Actions deployment workflow, and `README.md`.
- **Hossam Alzahrani & Team:** Repository setup, Firebase Authentication (`Login`, `Register`, `Profile`, `ProtectedRoute`), `Search` page and OpenTripMap integration, and `PlaceDetails` with Wikimedia/Wikidata/OpenStreetMap enrichment.