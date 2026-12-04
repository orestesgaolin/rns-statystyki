# Radio Nowy Świat Statistics

This project collects and visualizes statistics from Radio Nowy Świat playlist data.

## Features

- Collects play history from JSON files
- Stores data in SQLite database
- Retrieves metadata for songs (language, genre, etc.) using MusicBrainz API
- Generates statistics including:
  - Top artists
  - Top songs
  - Monthly play counts
  - Yearly trends
  - Language and genre distribution
- Interactive web visualization with filtering by year
- Smart data fetching (resumes from the last fetched date)
- Flexible command-line interface to run specific tasks
- Artist caching system to reduce API calls

## Structure

- `data/` - Contains raw JSON files with playlist data by date
- `website/` - Static website for visualizing the statistics
- `main.py` - Script to process JSON files and create the database
- `metadata.py` - Script to retrieve and process song metadata
- `database.py` - Database utilities and queries
- `export_stats.py` - Script to generate statistics JSON for the website
- `logger_config.py` - Centralized logging configuration
- `logs/` - Directory containing log files
- `playlist.db` - SQLite database with processed data
- `.env` - Configuration file for API key (not tracked in version control)

## Usage

### Configuration

Create a `.env` file in the project root with your API key:

```
RNS_API_KEY=your_api_key_here
```

### Command Line Arguments

The script supports the following command-line arguments:

```
python main.py [options]
```

Options:
- `--fetch` - Fetch data from API and save as JSON files
- `--create-db` - Create or recreate the database
- `--save-to-db` - Process JSON files and save to database
- `--process-metadata` - Process metadata for songs without it
- `--metadata-stats` - Show detailed metadata statistics
- `--api-key KEY` - Override the API key from the .env file
- `--limit N` - Limit metadata processing to N songs
- `--artist TEXT` - Filter songs by artist name substring
- `--exact-artist TEXT` - Filter songs by exact artist name
- `--title TEXT` - Filter songs by title substring
- `--clear-cache` - Clear the artist cache before processing

If no arguments are provided, the fetch, create-db, and save-to-db steps will be executed in sequence.

### Examples

Fetch new data only:
```
python main.py --fetch
```

Recreate the database from existing JSON files:
```
python main.py --create-db --save-to-db
```

Process metadata for songs without it (limited to 100 songs):
```
python main.py --process-metadata --limit 100
```

Show metadata statistics:
```
python main.py --metadata-stats
```

Process metadata for songs by a specific artist:
```
python main.py --process-metadata --artist "The Beatles"
```

Clear the artist cache and process metadata for a specific artist:
```
python main.py --clear-cache --process-metadata --exact-artist "David Bowie"
```

## Metadata Processing

The project uses the MusicBrainz API to retrieve metadata for songs, including:

- **Language**: Determined from the artist's country or area
- **Genre**: Extracted from artist tags
- **Publication Date**: (Where available)

### Artist Caching System

To improve performance and reduce API calls, the system maintains two caches:

1. **Artist Cache**: Stores basic artist information from initial searches
2. **Artist Details Cache**: Stores detailed artist information including tags

The caching system:
- Saves data to disk between runs in `artist_cache.json`
- Caches "not found" artists to avoid redundant searches
- Can be cleared using the `--clear-cache` option

### Logging

All operations are logged to files in the `logs/` directory:
- `rns_main.log` - Main script operations
- `metadata_processing.log` - Metadata retrieval operations
- `db_migration.log` - Database operations
- `export_stats.log` - Statistics export operations

## Updating the Website

After collecting data and processing metadata:

1. Run the export script:
```
python export_stats.py
```

2. This will generate updated JSON files in the `website/data/` directory
3. Open `website/index.html` in a browser to view the statistics

If no arguments are provided, all steps will be executed in sequence.

### Examples

Fetch new data only:
```
python main.py --fetch
```

Recreate the database from existing JSON files:
```
python main.py --create-db --save-to-db
```

Use a custom API key for a single run:
```
python main.py --fetch --api-key your_custom_key
```












## Statistics (as of 2026-12-04)

- First play: 2020-07-10 00:02:00
- Latest play: 2026-11-29 01:48:27
- Total plays: 529713
- Unique songs: 171829
- Songs with metadata: 138341 (80.51%)

### Language Distribution

| Language | Count | Percentage |
|----------|-------|------------|
| en-US | 41593 | 38.87% |
| en-GB | 20996 | 19.62% |
| pl | 14471 | 13.52% |
| fr | 7167 | 6.7% |
| de | 3869 | 3.62% |
| en-CA | 2559 | 2.39% |
| nl | 2012 | 1.88% |
| it | 2007 | 1.88% |
| en-AU | 1754 | 1.64% |
| es | 1641 | 1.53% |
| sv | 1524 | 1.42% |
| pt | 1213 | 1.13% |
| no | 967 | 0.9% |
| en-IE | 898 | 0.84% |
| ja | 786 | 0.73% |
| da | 541 | 0.51% |
| cs | 432 | 0.4% |
| ru | 357 | 0.33% |
| fi | 347 | 0.32% |
| uk | 340 | 0.32% |
| en-NZ | 336 | 0.31% |
| el | 240 | 0.22% |
| hu | 183 | 0.17% |
| ko | 132 | 0.12% |
| hi | 106 | 0.1% |
| ro | 95 | 0.09% |
| hr | 85 | 0.08% |
| sk | 81 | 0.08% |
| zh | 65 | 0.06% |
| sr | 56 | 0.05% |
| id | 56 | 0.05% |
| bg | 41 | 0.04% |
| tl | 34 | 0.03% |
| th | 18 | 0.02% |
| ms | 11 | 0.01% |
| en | 3 | 0.0% |

## Top 100 Artists (as of 2026-12-04)

| Rank | Artist | Play Count |
|------|--------|------------|
| 1 | The Rolling Stones | 1914 |
| 2 | The Beatles | 1422 |
| 3 | David Bowie | 1387 |
| 4 | U2 | 1186 |
| 5 | The Black Keys | 1157 |
| 6 | Fisz Emade Tworzywo | 1152 |
| 7 | The Cure | 1065 |
| 8 | Depeche Mode | 1038 |
| 9 | Sting | 1024 |
| 10 | Jungle | 1016 |
| 11 | Natalia Przybysz | 970 |
| 12 | Lenny Kravitz | 965 |
| 13 | John Mayer | 945 |
| 14 | Bruce Springsteen | 934 |
| 15 | Maanam | 915 |
| 16 | Foo Fighters | 914 |
| 17 | Nick Cave & The Bad Seeds | 907 |
| 18 | Queen | 883 |
| 19 | Red Hot Chili Peppers | 860 |
| 20 | Peter Gabriel | 850 |
| 21 | Florence + the Machine | 849 |
| 22 | Voo Voo | 845 |
| 23 | Moby | 836 |
| 24 | Arctic Monkeys | 819 |
| 25 | Iggy Pop | 802 |
| 26 | Arlo Parks | 792 |
| 27 | Black Pumas | 788 |
| 28 | Prince | 786 |
| 29 | Michael Kiwanuka | 778 |
| 30 | Kings of Leon | 768 |
| 31 | Coldplay | 753 |
| 32 | Metallica | 740 |
| 33 | Pearl Jam | 736 |
| 34 | Royal Blood | 724 |
| 35 | Amy Winehouse | 717 |
| 36 | Foals | 715 |
| 37 | Miles Kane | 697 |
| 38 | Billie Eilish | 694 |
| 39 | Brodka | 688 |
| 40 | Elvis Presley | 683 |
| 41 | Jessie Ware | 677 |
| 42 | Stevie Wonder | 670 |
| 43 | Nirvana | 669 |
| 44 | Krzysztof Zalewski | 664 |
| 45 | Little Simz | 660 |
| 46 | Aretha Franklin | 656 |
| 47 | PJ Harvey | 653 |
| 48 | Greta Van Fleet | 648 |
| 49 | Jack White | 646 |
| 50 | Kaleo | 643 |
| 51 | Eric Clapton | 634 |
| 52 | Chumbawamba | 630 |
| 53 | Queens of the Stone Age | 629 |
| 54 | Bob Dylan | 610 |
| 55 | Led Zeppelin | 605 |
| 56 | Marvin Gaye | 602 |
| 57 | Norah Jones | 601 |
| 58 | Johnny Cash | 599 |
| 59 | Paolo Nutini | 599 |
| 60 | R.E.M. | 594 |
| 61 | Joy Crookes | 586 |
| 62 | Tame Impala | 584 |
| 63 | Björk | 580 |
| 64 | Broken Bells | 580 |
| 65 | Kate Bush | 580 |
| 66 | Muse | 575 |
| 67 | Cold War Kids | 574 |
| 68 | Massive Attack | 574 |
| 69 | Fleetwood Mac | 572 |
| 70 | Jamiroquai | 571 |
| 71 | Jorja Smith | 571 |
| 72 | Morcheeba | 568 |
| 73 | Fontaines D.C. | 566 |
| 74 | Alicia Keys | 564 |
| 75 | Dave Matthews Band | 559 |
| 76 | Stereophonics | 559 |
| 77 | Alabama Shakes | 553 |
| 78 | The National | 553 |
| 79 | Dezerter | 548 |
| 80 | Hozier | 546 |
| 81 | Organek | 546 |
| 82 | Kaśka Sochacka | 541 |
| 83 | Elton John | 532 |
| 84 | Lana Del Rey | 531 |
| 85 | Curtis Harding | 527 |
| 86 | Guns N' Roses | 524 |
| 87 | Chris Stapleton | 520 |
| 88 | John Lennon | 519 |
| 89 | Oasis | 515 |
| 90 | Radiohead | 512 |
| 91 | Nina Simone | 510 |
| 92 | The Bamboos | 508 |
| 93 | Pink Floyd | 504 |
| 94 | Rival Sons | 503 |
| 95 | The White Stripes | 503 |
| 96 | The Heavy | 500 |
| 97 | The Record Company | 495 |
| 98 | IDLES | 493 |
| 99 | The Strokes | 493 |
| 100 | Black Pistol Fire | 491 |

## Top 100 Songs (as of 2026-12-04)

| Rank | Artist | Title | Play Count |
|------|--------|-------|------------|
| 1 | Chumbawamba | Enough Is Enough | 521 |
| 2 | The White Stripes | Fell in Love with a Girl | 257 |
| 3 | The Alan Parsons Project | Sirius | 252 |
| 4 | Bruce Cockburn | The Blues Got the World... | 215 |
| 5 | Earth | Je mi fajn | 202 |
| 6 | Voo Voo | Łajba | 193 |
| 7 | Monika Borzym, Kuba Badach, Wojciech Waglewski, Zbigniew Zamachowski | Tango Nowy Świat | 188 |
| 8 | Fisz Emade Tworzywo | Spektrum barw | 170 |
| 9 | John Mayer | Last Train Home | 164 |
| 10 | Arlo Parks | Hope | 156 |
| 11 | Kaśka Sochacka | Niebo było różowe | 153 |
| 12 | Fisz Emade Tworzywo | Za Mało Czasu | 143 |
| 13 | Tame Impala | The Less I Know the Better | 143 |
| 14 | The Redaktors | Chodź tu | 142 |
| 15 | Florence + the Machine | King | 140 |
| 16 | Dezerter | Żółć | 133 |
| 17 | Iggy Pop | Strung Out Johnny | 125 |
| 18 | Black Pumas | Colors | 123 |
| 19 | The Redaktors | By nie zapeszyć | 120 |
| 20 | Sting | Rushing Water | 118 |
| 21 | Iggy Pop | Morning Show | 116 |
| 22 | The Pretenders | I Didn't Know When to Stop | 112 |
| 23 | Johnny Cash | Hurt | 110 |
| 24 | Mazzy Star | Fade Into You | 109 |
| 25 | Creedence Clearwater Revival | Green River | 108 |
| 26 | Natalia Przybysz | Zew | 108 |
| 27 | Rammstein | Zeit | 107 |
| 28 | Broken Bells | The Ghost Inside | 106 |
| 29 | Fatboy Slim | Praise You | 105 |
| 30 | Fleetwood Mac | Dreams | 105 |
| 31 | Harry Styles | Watermelon Sugar | 103 |
| 32 | Peter Bjorn And John | Young Folks | 102 |
| 33 | Maria Peszek | Lovesong | 101 |
| 34 | Primal Scream | Movin' on Up | 101 |
| 35 | Benjamin Booker | Believe | 99 |
| 36 | Rival Sons | Shooting Stars | 99 |
| 37 | Brodka | Sadza | 98 |
| 38 | TOTO | Hold the Line | 98 |
| 39 | The Avalanches | Since I Left You | 97 |
| 40 | The Black Keys | Wild Child | 97 |
| 41 | Asaf Avidan | Love It Or Leave It | 96 |
| 42 | The Buena Vista Social Club | Chan Chan | 96 |
| 43 | John Lennon | Imagine | 95 |
| 44 | Lianne La Havas | Can't Fight | 95 |
| 45 | Alabama Shakes | Don't Wanna Fight | 94 |
| 46 | Dolly Parton | Jolene | 92 |
| 47 | Faith No More | Midlife Crisis | 92 |
| 48 | Fleet Foxes | Can I Believe You | 92 |
| 49 | Black Sabbath | Paranoid | 91 |
| 50 | Counting Crows | Mr. Jones | 91 |
| 51 | Depeche Mode | Policy of Truth | 91 |
| 52 | Gregory Porter | Revival | 91 |
| 53 | Bobby Gillespie & Jehnny Beth | Stones of Silence | 90 |
| 54 | Guns N' Roses | Welcome To The Jungle | 90 |
| 55 | Jungle | All Of The Time | 90 |
| 56 | My Morning Jacket | Love Love Love | 90 |
| 57 | Spin Doctors | Two Princes | 90 |
| 58 | The Black Keys | Go | 90 |
| 59 | The Stranglers | Golden Brown | 90 |
| 60 | Edwyn Collins | A Girl Like You | 89 |
| 61 | Nirvana | The Man Who Sold The World | 89 |
| 62 | Cage The Elephant | Ain't No Rest for the Wicked | 88 |
| 63 | David Bowie | Heroes | 88 |
| 64 | Maanam | Lipstick on the Glass | 88 |
| 65 | America | A Horse with No Name | 87 |
| 66 | Dido | Here With Me | 87 |
| 67 | Otis Redding | Hard to Handle | 87 |
| 68 | The Redaktors | Policzę do trzech | 87 |
| 69 | Elton John | Rocket Man (I Think It's Going To Be A Long, Long Time) | 86 |
| 70 | Eva Cassidy | Wade In The Water | 86 |
| 71 | Kate Bush | Running Up That Hill (A Deal with God) | 86 |
| 72 | Stone Temple Pilots | Interstate Love Song | 86 |
| 73 | The Beatles | Here Comes The Sun | 86 |
| 74 | The Beatles | Something | 86 |
| 75 | Travis | Sing | 86 |
| 76 | Audioslave | Gasoline | 85 |
| 77 | Massive Attack | Unfinished Sympathy | 85 |
| 78 | Michael Kiwanuka | Cold Little Heart | 85 |
| 79 | Mick Jagger | Strange Game | 85 |
| 80 | The Strokes | Brooklyn Bridge to Chorus | 85 |
| 81 | Catfish and the Bottlemen | Basically | 84 |
| 82 | Greentea Peng | Hu Man | 84 |
| 83 | Jill Scott | Lovely Day | 84 |
| 84 | Stone Temple Pilots | Fare Thee Well | 84 |
| 85 | Sublime | Doin' Time | 84 |
| 86 | Beirut | Perth | 83 |
| 87 | Goldfrapp | Happiness | 83 |
| 88 | Hooverphonic | Summer Sun | 83 |
| 89 | Tame Impala | Lost In Yesterday | 83 |
| 90 | Artur Rojek, CatchUp, Magiera | Pusty | 82 |
| 91 | Bibio | Old Graffiti | 82 |
| 92 | Biffy Clyro | Black Chandelier | 82 |
| 93 | Black Pistol Fire | Pick Your Poison | 82 |
| 94 | Caesars | Jerk It Out | 82 |
| 95 | Collective Soul | Precious Declaration | 82 |
| 96 | Guts | And the Living Is Easy | 82 |
| 97 | Kaleo | Hey Gringo | 82 |
| 98 | Natalia Przybysz | Oko cyklonu | 82 |
| 99 | Nirvana | Heart-Shaped Box | 82 |
| 100 | Pablopavo i Ludziki | Prowadzimy czynności | 82 |
