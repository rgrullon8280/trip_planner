# Trip Option Mapper

**Trip Option Mapper** is a sophisticated, **mostly client-side** single-page web application that transforms travel planning by allowing users to upload CSV itinerary data and visualize comprehensive trip options on interactive maps with real-time routing capabilities.

![Trip Option Mapper](https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&h=400&fit=crop)

## 🚀 Features

### **CSV Data Import & Management**

- **Dual CSV Support**: Upload main itinerary files (stops with cities, hotels, dates, coordinates) and separate daily activities files (restaurants, attractions, scheduling)
- **Smart Data Processing**: Automatic parsing and validation of CSV files with comprehensive error handling
- **Multi-Option Support**: Manage multiple trip itinerary options simultaneously with easy switching between scenarios

### **Interactive Map Visualization**

- **Leaflet-Powered Mapping**: Professional-grade map interface with OpenStreetMap integration
- **OSRM Real-Time Routing**: Actual driving directions and route calculations between stops
- **Dual Routing Modes**: Main itinerary routing between stops + optional day-by-day local routing (walk/drive profiles)
- **Dynamic Map Controls**: Toggle activity markers, routing lines, and focus on specific stops with zoom

### **Advanced Stop & Activity Management**

- **Hierarchical Data Structure**: Stops contain multiple days of scheduled activities
- **19 Activity Categories**: Comprehensive classification system (restaurants, museums, tours, transportation, hotels, spas, entertainment, sports, nature, cultural sites, markets, beaches, etc.)
- **Visual Category System**: Color-coded markers and icons for each activity type
- **Expandable Stop Cards**: Collapsible interface showing detailed stop information and daily activities

## 🛠️ In-App Editing Suite

### **Full CRUD Operations**

- **Stop Management**: Add, edit, delete, and reorder stops with drag-and-drop functionality
- **Activity Management**: Complete lifecycle management for activities within stops
- **Modal-Based Forms**: Professional form interfaces with validation and geocoding
- **Address Search Integration**: Smart address lookup with coordinate auto-population

### **Data Persistence & Export**

- **localStorage Autosave**: Automatic saving of all changes with dirty state tracking
- **CSV Export**: Download updated itinerary and activities data as CSV files
- **Undo Protection**: Confirmation dialogs for destructive operations

## 💻 User Experience Features

### **Responsive Design**

- **Multi-Panel Layout**: Sticky header, left map panel, right details panel
- **Mobile-Optimized**: Fully responsive with touch-friendly interactions
- **Accessibility Features**: Proper ARIA labels, keyboard navigation, screen reader support

### **Interactive Synchronization**

- **Bi-Directional Highlighting**: Click stops/activities on map or in panels for cross-highlighting
- **Hover Tooltips**: Rich information popups with Google Maps integration links
- **Focus & Zoom**: Automatic map centering and zooming when selecting stops or activities
- **Visual Feedback**: Pulse animations and highlighting for selected elements

### **Advanced Map Interactivity**

- **Marker Clustering**: Intelligent grouping of activity markers
- **Layer Controls**: Toggle visibility of different map elements
- **Route Visualization**: Color-coded routing lines with distance/time information
- **Custom Tooltips**: Enhanced tooltip styling with proper z-index management

## 🏗️ Technical Architecture

### **Client-Side Focus**

- **Minimal Backend Dependencies**: Operates entirely in the browser with local data processing
- **Real-Time Updates**: Instant feedback without server round-trips
- **Offline Capability**: Core functionality works without internet (except routing and geocoding)

### **Modern React Architecture**

- **Custom Hooks**: Separated state management (`useTripState`, `useMapState`, `useModalState`)
- **Handler Modules**: Organized event handling (`fileHandlers`, `mapHandlers`, `crudHandlers`)
- **Utility Functions**: Modular helper functions for data processing and UI interactions
- **TypeScript Integration**: Full type safety across the application

### **Performance Optimizations**

- **Route Caching**: Intelligent caching of routing calculations
- **Selective Re-rendering**: Optimized React updates with proper memoization
- **Lazy Loading**: Efficient resource loading for better performance

## 📊 Data Management

### **Comprehensive Data Validation**

- **CSV Schema Validation**: Ensures proper column structure and data types
- **Geocoding Integration**: Automatic coordinate lookup for addresses
- **Error Reporting**: Detailed feedback for data import issues
- **Data Integrity**: Maintains relationships between stops and activities

### **Export Capabilities**

- **Standardized CSV Output**: Maintains compatibility with original import format
- **One-click "Copy to Notes/Docs"**: Export rich-text Markdown summary that mirrors DetailsPanel structure for easy sharing
- **Bulk Operations**: Clear all options, stops, or activities with confirmation
- **State Persistence**: Maintains user preferences and session data

## 🚀 Getting Started

### Prerequisites

- Modern web browser with JavaScript enabled
- Internet connection for routing and geocoding services

### Usage

1. **Upload Data**: Use the header controls to upload your itinerary CSV and activities CSV files
2. **Visualize**: View your trip options on the interactive map with automatic routing
3. **Edit**: Click on any stop or activity to edit, or use the "+" buttons to add new items
4. **Organize**: Drag and drop to reorder stops, expand/collapse stop details
5. **Share**: Use "Copy to Notes" to export a formatted summary to your clipboard for sharing or documentation
6. **Export**: Download your updated data as CSV files for external use

### CSV Format Examples

**Itinerary CSV Format:**

```csv
option_id,stop_id,order_index,start_date,end_date,city_or_area,latitude,longitude,hotel_name,hotel_url,notes,travel_mode,est_drive_minutes_to_next,nightly_rate,nights
```

**Activities CSV Format:**

```csv
option_id,stop_id,activity_id,date,start_time,end_time,activity_name,activity_type,description,address,latitude,longitude,website_url,booking_url,notes
```

## 📁 Project Structure

```
├── App.tsx                    # Main application component
├── components/                # React components
│   ├── Header.tsx            # Main navigation and controls
│   ├── MapPanel.tsx          # Interactive map display
│   ├── DetailsPanel.tsx      # Trip details sidebar
│   ├── StopFormModal.tsx     # Stop editing modal
│   ├── ActivityFormModal.tsx # Activity editing modal
│   └── ui/                   # Shadcn/ui components
├── hooks/                    # Custom React hooks
│   ├── useTripState.ts       # Trip data state management
│   ├── useMapState.ts        # Map interaction state
│   └── useModalState.ts      # Modal visibility state
├── handlers/                 # Event handler modules
│   ├── fileHandlers.ts       # CSV import/export logic
│   ├── mapHandlers.ts        # Map interaction handlers
│   └── crudHandlers.ts       # Create/update/delete operations
├── utils/                    # Utility functions
│   ├── csvParser.ts          # CSV parsing logic
│   ├── geocoder.ts           # Address geocoding
│   ├── dataUtils.ts          # Data manipulation helpers
│   ├── markdownExport.ts     # Markdown generation for copy-to-notes
│   └── tripHelpers.ts        # Trip-specific utilities
├── types/                    # TypeScript type definitions
│   └── trip.ts               # Core data models
└── styles/                   # Global styles and Tailwind config
    └── globals.css           # Global CSS with custom map styling
```

## 🔧 Technologies Used

- **React 18** with TypeScript for the UI framework
- **Tailwind CSS v4** for styling with custom design tokens
- **Leaflet** for interactive maps with OpenStreetMap
- **OSRM** for real-time routing calculations
- **Shadcn/ui** for consistent UI components
- **Lucide React** for icons
- **localStorage** for client-side data persistence

## 🤝 Contributing

This application represents a complete trip planning solution that bridges the gap between static itinerary documents and dynamic, interactive travel visualization, all while maintaining the flexibility and responsiveness of a modern client-side web application.

### Development Guidelines

- Follow the existing TypeScript patterns and component structure
- Maintain the separation of concerns between hooks, handlers, and utilities
- Test map functionality across different screen sizes
- Ensure accessibility standards are maintained
- Update type definitions when modifying data structures

## 📝 License

This project is available for use under standard open source practices. Please ensure proper attribution when using or modifying the codebase.

---

**Built with ❤️ for travelers who want to visualize their journey before they go**