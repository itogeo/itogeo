# Image and data credits

| File | What it is | Source |
|---|---|---|
| manhattan-photo*.webp | Aerial photo of fields around Manhattan, Montana | USGS, The National Map, USGSImageryOnly tiles, read 2026-12-24. Public domain |
| manhattan-map*.webp, ../tiles/manhattan/ | The front page map (-111.50, 45.735, -111.225, 45.945), read 2026-12-24 | Property lines: Montana State Library county file, 2026-12-01. A click also shows the property address, the kind of owner (worked out from words like LLC or Trust in the record) and the town and state the tax mail goes to. Owner names and mailing streets are not in the tiles. Roads, water, public land, soils: Montana State Library open data. Farm fields: Montana Statewide Irrigation Dataset (DNRC). Crop in each field: the most common class inside it in the USDA NASS Cropland Data Layer 2025 (30 m); fields without irrigation are patches of one crop of 15 acres or more. Wetland and riparian: USFWS National Wetlands Inventory. Water rights: DNRC. Flood zones: DNRC, from FEMA. Wildlife ranges, fish, fishing access: Montana FWP. Rock units: USGS SGMC (doi 10.5066/F7WH2N65). Zoning: Manhattan zoning map (town's planner, ArcGIS Online), joined into zones, no addresses; Belgrade and Gallatin County. Schools: NCES. Groundwater contours, channel migration, sewer districts: Gallatin County. Traffic: FHWA HPMS 2024. Bridge work: Montana DOT. Railroad: FRA North American Rail Network, through the BTS National Transportation Atlas. Buildings: FEMA USA Structures. Power lines, bridges, dams, river gauge: federal and state inventories. No owner names or addresses |
| bozeman-base.webp | Soft map under the Bozeman buildings (-111.27, 45.612, -110.94, 45.752), read 2026-12-24 | Hills: Mapzen terrain tiles on AWS (USGS 3DEP, SRTM). Roads, streams and lakes: Montana State Library open data |
| ../wells.json | 783 wells and boreholes with the driller's log, depth and water level. Only those whose position was measured (GPS or map); wells placed by section are left out. Site names, which hold owners' names, are left out | Montana Bureau of Mines and Geology, GWIC database, downloaded 2026-06-30 |
| stack-*.webp, ../stack.json | Seven sheets for midtown Bozeman (-111.0607, 45.6755, -111.0283, 45.6981) | Photo: USGS. Zoning (2026-12-16), permits (issued 2020-01 to 2026-12-15) and planning files: City of Bozeman. Lots: Montana State Library. Buildings: FEMA USA Structures. Recorded documents (2023-06-21 to 2026-12-15): Gallatin County recorder index, as matched to lots by Data4. No names of people, and no loan or tax records shown |
| ../maplibre/ | MapLibre GL JS 6.23.1 | BSD 3-Clause, LICENSE.txt in the folder |
| ../bozeman-buildings.bin | 29,035 building points and the year each was built, 1860 to 2026 | Years: Montana Department of Revenue. Positions: partly Overture Maps (OpenStreetMap, Microsoft), ODbL 1.0, so this file is offered under ODbL 1.0. A building with no recorded year is left out, and so is one that no longer stands |
| snowline.webp | Still of the live Snowline section, shown until it loads or if it cannot. 2026-12-24 | Snowline (https://github.com/itogeo/line): modified Copernicus Sentinel data, USDA NRCS SNOTEL, Montana Mesonet and other wind stations, Mapzen terrain tiles |
| bozeman-creek.webp | Sentinel-2, 2026-10-03. Area -111.28, 45.40, -110.92, 45.74 | same |
| great-falls.webp | Landsat 8, 2024-06-14 | NASA Earth Observatory / USGS, https://earthobservatory.nasa.gov/images/154401 |
| beartooths.webp | Landsat 8, 2018 | NASA Earth Observatory / USGS, https://earthobservatory.nasa.gov/images/146650 |
| salmon.webp | "Salmon River near Lower Stanley, Idaho" by Katja Schulz, cropped | CC BY 2.0, https://www.flickr.com/photos/treegrow/15206299986/ |

Satellite and aerial images are scaled to true proportions and brightened for display.

Left out on purpose: conservation easements (the State Library's metadata asks people not to pass the file on) and the
Montana Natural Heritage Program wetland map (its agreement restricts republishing). Checked 2026-12-24.
