/* Cruise · reserva nueva (book2) — datos fijos.
   B2_AIRPORTS: copia literal de window.__VR_AIRPORTS de book.html (los mismos
   51 aeropuertos, terminales, puertas y recargo que ya usa la página vieja;
   el servidor cobra el recargo por airport_code). Si se toca allá, copiarlo aquí.
   B2_IATA: nombre de aerolínea → código, igual que kAirlineIata de la app
   (lib/data/airport_airlines.dart); el logo sale de /static/airlines/{IATA}.png.
   B2_PORTS: entrada principal de cada puerto, de lib/data/cruise_ports.dart.
   B2_TIERS: las categorías que cotiza /bookings/web/quote (STANDARD, COMPACT,
   ELECTRIC_PRO, PREMIUM, BLACK). Electric Pro (quoted:true) solo sale si la
   cotización la trae (servidor 2026-12-16). Los datos de cada carro salen del
   código de la app (tier_page_strings.dart / tier_showcase.dart / ride_quote.dart:
   Electric Pro = 5 puestos), nada inventado. */
(function(){
'use strict';
window.B2_AIRPORTS = [
  /* FLORIDA */
  /* lab:1 = sin recargo de aeropuerto: solo cambia la dirección (is_airport nunca se manda) */
  {code:'MIA',name:'Miami International Airport',cityState:'Miami, FL',surcharge:5,lat:25.7959,lng:-80.2870,terminals:[
    {name:'Terminal D (North)',airlines:['American Airlines','American Eagle','British Airways','Finnair','Iberia'],doors:['Door D1','Door D3','Door D5','Door D7','Door D9']},
    {name:'Terminal E (North)',airlines:['LATAM Airlines','Avianca','Aeromexico','Copa Airlines','Air France','KLM'],doors:['Door E1','Door E3','Door E5','Door E7']},
    {name:'Terminal F (Central)',airlines:['Air Canada','Alaska Airlines','JetBlue','Spirit Airlines'],doors:['Door F1','Door F3','Door F5']},
    {name:'Terminal G (South)',airlines:['Delta Air Lines','United Airlines','Southwest Airlines','Silver Airways'],doors:['Door G1','Door G3','Door G5','Door G7']},
    {name:'Terminal H (South)',airlines:['Caribbean Airlines','Bahamasair','Frontier Airlines','Sun Country'],doors:['Door H1','Door H3','Door H5']},
    {name:'Terminal J (South)',airlines:['Charter / Private','Viva Aerobus','Volaris'],doors:['Door J1','Door J3']}
  ]},
  {code:'FLL',name:'Fort Lauderdale-Hollywood Intl',cityState:'Fort Lauderdale, FL',surcharge:5,lat:26.0725,lng:-80.1528,terminals:[
    {name:'Terminal 1',airlines:['Delta Air Lines','Spirit Airlines'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 2',airlines:['JetBlue Airways','Alaska Airlines'],doors:['Door 2A','Door 2B']},
    {name:'Terminal 3',airlines:['American Airlines','Air Canada'],doors:['Door 3A','Door 3B','Door 3C']},
    {name:'Terminal 4',airlines:['Southwest Airlines','United Airlines','Frontier Airlines','Sun Country'],doors:['Door 4A','Door 4B','Door 4C','Door 4D']}
  ]},
  {code:'MCO',name:'Orlando International Airport',cityState:'Orlando, FL',surcharge:5,lat:28.4312,lng:-81.3081,terminals:[
    {name:'Terminal A (Gates 1-29)',airlines:['Delta Air Lines','JetBlue Airways','Spirit Airlines','Frontier Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B (Gates 30-59)',airlines:['Southwest Airlines','United Airlines','Alaska Airlines','Sun Country'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C (South)',airlines:['American Airlines','Air Canada','British Airways','WestJet'],doors:['Door C1','Door C2','Door C3']}
  ]},
  {code:'PBI',lab:1,name:'Palm Beach · Donald J. Trump Intl',cityState:'West Palm Beach, FL',surcharge:0,lat:26.6832,lng:-80.0956,terminals:[]},
  {code:'TPA',name:'Tampa International Airport',cityState:'Tampa, FL',surcharge:5,lat:27.9755,lng:-82.5332,terminals:[
    {name:'Main Terminal — Airside A',airlines:['Southwest Airlines','Sun Country','Breeze Airways'],doors:['Red Side — Door 1','Red Side — Door 2','Red Side — Door 3']},
    {name:'Main Terminal — Airside C',airlines:['Delta Air Lines','Spirit Airlines','Frontier Airlines'],doors:['Blue Side — Door 1','Blue Side — Door 2','Blue Side — Door 3']},
    {name:'Main Terminal — Airside E',airlines:['American Airlines','United Airlines','Alaska Airlines','JetBlue Airways','Air Canada'],doors:['Yellow Side — Door 1','Yellow Side — Door 2','Yellow Side — Door 3']},
    {name:'Main Terminal — Airside F',airlines:['British Airways','WestJet','Aeromexico','LATAM Airlines'],doors:['Green Side — Door 1','Green Side — Door 2']}
  ]},
  {code:'JAX',name:'Jacksonville International Airport',cityState:'Jacksonville, FL',surcharge:4,lat:30.4941,lng:-81.6879,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Arrivals — Door 1','Arrivals — Door 2','Arrivals — Door 3']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','JetBlue Airways','Spirit Airlines','Sun Country'],doors:['Arrivals — Door 4','Arrivals — Door 5','Arrivals — Door 6']}
  ]},
  {code:'RSW',name:'Southwest Florida International',cityState:'Fort Myers, FL',surcharge:4,lat:26.5362,lng:-81.7552,terminals:[
    {name:'Main Terminal — Concourse C',airlines:['Delta Air Lines','United Airlines','Spirit Airlines','Frontier Airlines'],doors:['Door C1','Door C2','Door C3']},
    {name:'Main Terminal — Concourse D',airlines:['American Airlines','Southwest Airlines','JetBlue Airways','Sun Country','Allegiant Air'],doors:['Door D1','Door D2','Door D3','Door D4']}
  ]},
  /* NEW YORK */
  {code:'JFK',name:'John F. Kennedy International',cityState:'New York, NY',surcharge:8,lat:40.6413,lng:-73.7781,terminals:[
    {name:'Terminal 1',airlines:['Lufthansa','Air France','Korean Air','Japan Airlines','Swiss','TAP Air Portugal','Royal Jordanian'],doors:['Door 1A','Door 1B','Door 1C','Door 1D']},
    {name:'Terminal 2',airlines:['Delta Air Lines (regional)'],doors:['Door 2A','Door 2B']},
    {name:'Terminal 4',airlines:['Delta Air Lines','Virgin Atlantic','Etihad Airways','Emirates','Air India','WestJet','Aeromexico'],doors:['Door 4A','Door 4B','Door 4C','Door 4D','Door 4E']},
    {name:'Terminal 5',airlines:['JetBlue Airways'],doors:['Door 5A','Door 5B','Door 5C']},
    {name:'Terminal 7',airlines:['British Airways','Iberia','Aer Lingus'],doors:['Door 7A','Door 7B','Door 7C']},
    {name:'Terminal 8',airlines:['American Airlines','Finnair','Qatar Airways','Royal Air Maroc','Alaska Airlines'],doors:['Door 8A','Door 8B','Door 8C','Door 8D']}
  ]},
  {code:'LGA',name:'LaGuardia Airport',cityState:'New York, NY',surcharge:7,lat:40.7769,lng:-73.8740,terminals:[
    {name:'Terminal A',airlines:['Southwest Airlines','Spirit Airlines','Sun Country'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['American Airlines','Alaska Airlines','Air Canada','United Airlines'],doors:['Door B1','Door B2','Door B3','Door B4']},
    {name:'Terminal C & D',airlines:['Delta Air Lines','Delta Connection','WestJet','JetBlue Airways'],doors:['Door C1','Door C2','Door D1','Door D2']}
  ]},
  {code:'EWR',name:'Newark Liberty International',cityState:'Newark, NJ',surcharge:7,lat:40.6895,lng:-74.1745,terminals:[
    {name:'Terminal A',airlines:['Southwest Airlines','Frontier Airlines','Spirit Airlines','Sun Country'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['Delta Air Lines','American Airlines','Alaska Airlines','Air Canada'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C',airlines:['United Airlines','United Express','Lufthansa','British Airways','Air France','KLM','Turkish Airlines'],doors:['Door C1','Door C2','Door C3','Door C4']}
  ]},
  /* CALIFORNIA */
  {code:'LAX',name:'Los Angeles International',cityState:'Los Angeles, CA',surcharge:6,lat:33.9416,lng:-118.4085,terminals:[
    {name:'Terminal 1',airlines:['Southwest Airlines','WestJet'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 2',airlines:['Air Canada','WestJet (intl)','Condor','Frontier Airlines'],doors:['Door 2A','Door 2B','Door 2C']},
    {name:'Terminal 3',airlines:['Alaska Airlines','Spirit Airlines','Hawaiian Airlines'],doors:['Door 3A','Door 3B','Door 3C']},
    {name:'Terminal 4',airlines:['American Airlines'],doors:['Door 4A','Door 4B','Door 4C','Door 4D']},
    {name:'Terminal 5',airlines:['Delta Air Lines','Spirit Airlines','Sun Country'],doors:['Door 5A','Door 5B','Door 5C']},
    {name:'Terminal 6',airlines:['United Airlines (connections)','Volaris'],doors:['Door 6A','Door 6B']},
    {name:'Terminal 7',airlines:['United Airlines'],doors:['Door 7A','Door 7B','Door 7C']},
    {name:'Tom Bradley International',airlines:['LATAM Airlines','Qantas','China Southern','EVA Air','ANA','Korean Air','Cathay Pacific','Singapore Airlines','British Airways','Aeromexico'],doors:['Door B1','Door B2','Door B3','Door B4','Door B5']}
  ]},
  {code:'SFO',name:'San Francisco International',cityState:'San Francisco, CA',surcharge:6,lat:37.6213,lng:-122.3790,terminals:[
    {name:'Terminal 1 (Harvey Milk)',airlines:['Southwest Airlines','Alaska Airlines','Delta regional'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 2',airlines:['American Airlines','Alaska Airlines','Virgin America'],doors:['Door 2A','Door 2B','Door 2C']},
    {name:'Terminal 3',airlines:['United Airlines (domestic)','JetBlue Airways','Frontier Airlines'],doors:['Door 3A','Door 3B','Door 3C']},
    {name:'International Terminal A',airlines:['Air France','KLM','Lufthansa','British Airways','Cathay Pacific','Japan Airlines','ANA','Singapore Airlines','Korean Air','Air Canada (intl)'],doors:['Door IA1','Door IA2','Door IA3','Door IA4']},
    {name:'International Terminal G',airlines:['United Airlines (intl)','Air China','Turkish Airlines','Aeromexico'],doors:['Door IG1','Door IG2','Door IG3']}
  ]},
  {code:'SAN',name:'San Diego International',cityState:'San Diego, CA',surcharge:5,lat:32.7338,lng:-117.1933,terminals:[
    {name:'Terminal 1',airlines:['Southwest Airlines','Alaska Airlines','Frontier Airlines','Spirit Airlines'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 2',airlines:['American Airlines','Delta Air Lines','United Airlines','JetBlue Airways','Air Canada','British Airways'],doors:['Door 2A','Door 2B','Door 2C','Door 2D']}
  ]},
  {code:'SJC',name:'San José Mineta International',cityState:'San Jose, CA',surcharge:5,lat:37.3639,lng:-121.9289,terminals:[
    {name:'Terminal A',airlines:['Southwest Airlines','Alaska Airlines','Spirit Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['American Airlines','Delta Air Lines','United Airlines','JetBlue Airways'],doors:['Door B1','Door B2','Door B3']}
  ]},
  {code:'OAK',name:'Oakland International Airport',cityState:'Oakland, CA',surcharge:5,lat:37.7213,lng:-122.2207,terminals:[
    {name:'Terminal 1',airlines:['Southwest Airlines','Alaska Airlines'],doors:['Arrivals — Door 1','Arrivals — Door 2']},
    {name:'Terminal 2',airlines:['Spirit Airlines','JetBlue Airways','United Airlines','LATAM Airlines'],doors:['Arrivals — Door 3','Arrivals — Door 4','Arrivals — Door 5']}
  ]},
  {code:'SMF',name:'Sacramento International',cityState:'Sacramento, CA',surcharge:5,lat:38.6954,lng:-121.5908,terminals:[
    {name:'Terminal A',airlines:['Southwest Airlines','Alaska Airlines','Frontier Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['American Airlines','Delta Air Lines','United Airlines','JetBlue Airways','Spirit Airlines'],doors:['Door B1','Door B2','Door B3','Door B4']}
  ]},
  /* GEORGIA */
  {code:'ATL',name:'Hartsfield-Jackson Atlanta Intl',cityState:'Atlanta, GA',surcharge:5,lat:33.6407,lng:-84.4277,terminals:[
    {name:'Domestic North Terminal',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines','Sun Country','Allegiant Air'],doors:['Door N1','Door N2','Door N3','Door N4']},
    {name:'Domestic South Terminal',airlines:['Delta Air Lines','Delta Connection','Endeavor Air','American Airlines','United Airlines'],doors:['Door S1','Door S2','Door S3','Door S4']},
    {name:'International Terminal',airlines:['Air France','KLM','British Airways','Aeromexico','Air Canada','Virgin Atlantic','Korean Air','Turkish Airlines','WestJet'],doors:['Door F1','Door F2','Door F3','Door F4']}
  ]},
  /* ILLINOIS */
  {code:'ORD',name:"Chicago O'Hare International",cityState:'Chicago, IL',surcharge:5,lat:41.9742,lng:-87.9073,terminals:[
    {name:'Terminal 1 (B & C Concourses)',airlines:['United Airlines','United Express'],doors:['Door 1B1','Door 1B2','Door 1C1','Door 1C2']},
    {name:'Terminal 2 (E Concourse)',airlines:['United Express (additional)','Air Canada'],doors:['Door 2E1','Door 2E2']},
    {name:'Terminal 3 (G, H, K Concourses)',airlines:['American Airlines','American Eagle','Alaska Airlines'],doors:['Door 3G','Door 3H','Door 3K']},
    {name:'Terminal 5 (International)',airlines:['Lufthansa','British Airways','Air France','KLM','Iberia','LATAM Airlines','Aeromexico','Emirates','Ethiopian Airlines'],doors:['Door 5M','Door 5L']}
  ]},
  {code:'MDW',name:'Chicago Midway International',cityState:'Chicago, IL',surcharge:5,lat:41.7868,lng:-87.7522,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['Southwest Airlines','Frontier Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','Spirit Airlines','Sun Country'],doors:['Door B1','Door B2','Door B3','Door B4']}
  ]},
  /* TEXAS */
  {code:'DFW',name:'Dallas/Fort Worth International',cityState:'Dallas, TX',surcharge:5,lat:32.8998,lng:-97.0403,terminals:[
    {name:'Terminal A',airlines:['American Airlines (intl)'],doors:['Door A1','Door A2','Door A3','Door A4']},
    {name:'Terminal B',airlines:['American Airlines (domestic)'],doors:['Door B1','Door B2','Door B3','Door B4']},
    {name:'Terminal C',airlines:['American Airlines (domestic)'],doors:['Door C1','Door C2','Door C3']},
    {name:'Terminal D (International)',airlines:['Aeromexico','Air France','British Airways','Emirates','Japan Airlines','Korean Air','Lufthansa','Qantas','WestJet'],doors:['Door D1','Door D2','Door D3','Door D4']},
    {name:'Terminal E',airlines:['Frontier Airlines','Spirit Airlines','Sun Country','Southwest Airlines','Alaska Airlines'],doors:['Door E1','Door E2','Door E3']}
  ]},
  {code:'IAH',name:'George Bush Intercontinental',cityState:'Houston, TX',surcharge:5,lat:29.9902,lng:-95.3368,terminals:[
    {name:'Terminal A',airlines:['United Airlines (domestic)'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['United Airlines (domestic)'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C',airlines:['United Airlines (hub)'],doors:['Door C1','Door C2','Door C3','Door C4']},
    {name:'Terminal D (International)',airlines:['United Airlines (intl)','Aeromexico','Air Canada','Lufthansa','British Airways','Copa Airlines','LATAM Airlines'],doors:['Door D1','Door D2','Door D3','Door D4']},
    {name:'Terminal E',airlines:['United Express','Southwest Airlines','Spirit Airlines'],doors:['Door E1','Door E2','Door E3']}
  ]},
  {code:'HOU',name:'William P. Hobby Airport',cityState:'Houston, TX',surcharge:5,lat:29.6454,lng:-95.2789,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['Southwest Airlines','Sun Country'],doors:['Door A1','Door A2','Door A3']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','Delta Air Lines'],doors:['Door B1','Door B2','Door B3','Door B4']}
  ]},
  {code:'DAL',name:'Dallas Love Field',cityState:'Dallas, TX',surcharge:5,lat:32.8471,lng:-96.8518,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['Southwest Airlines','Delta Air Lines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','United Airlines','American Airlines'],doors:['Door B1','Door B2','Door B3']}
  ]},
  {code:'AUS',name:'Austin-Bergstrom International',cityState:'Austin, TX',surcharge:5,lat:30.1945,lng:-97.6699,terminals:[
    {name:'Barbara Jordan Terminal — Concourse A',airlines:['Southwest Airlines','American Airlines','Alaska Airlines','Spirit Airlines'],doors:['Door A1','Door A2','Door A3','Door A4']},
    {name:'Barbara Jordan Terminal — Concourse B',airlines:['Delta Air Lines','United Airlines','JetBlue Airways','Frontier Airlines','Air Canada','British Airways'],doors:['Door B1','Door B2','Door B3','Door B4']}
  ]},
  {code:'SAT',name:'San Antonio International',cityState:'San Antonio, TX',surcharge:4,lat:29.5337,lng:-98.4698,terminals:[
    {name:'Terminal A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['Southwest Airlines','Frontier Airlines','Spirit Airlines','Alaska Airlines'],doors:['Door B1','Door B2','Door B3']}
  ]},
  /* NEVADA */
  {code:'LAS',name:'Harry Reid International',cityState:'Las Vegas, NV',surcharge:6,lat:36.0840,lng:-115.1537,terminals:[
    {name:'Terminal 1',airlines:['Delta Air Lines','Southwest Airlines','Alaska Airlines','Spirit Airlines','Sun Country'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 3',airlines:['American Airlines','United Airlines','JetBlue Airways','Frontier Airlines','Hawaiian Airlines'],doors:['Door 3A','Door 3B','Door 3C','Door 3D']}
  ]},
  /* COLORADO */
  {code:'DEN',name:'Denver International Airport',cityState:'Denver, CO',surcharge:5,lat:39.8561,lng:-104.6737,terminals:[
    {name:'Jeppesen Terminal — Concourse A',airlines:['United Airlines','United Express','Spirit Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Jeppesen Terminal — Concourse B',airlines:['Southwest Airlines','Frontier Airlines','Alaska Airlines','Sun Country'],doors:['Door B1','Door B2','Door B3','Door B4']},
    {name:'Jeppesen Terminal — Concourse C',airlines:['American Airlines','Delta Air Lines','JetBlue Airways','Air Canada','Lufthansa','British Airways'],doors:['Door C1','Door C2','Door C3','Door C4']}
  ]},
  /* MASSACHUSETTS */
  {code:'BOS',name:'Boston Logan International',cityState:'Boston, MA',surcharge:6,lat:42.3656,lng:-71.0096,terminals:[
    {name:'Terminal A',airlines:['American Airlines','Alaska Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['Southwest Airlines','Sun Country','JetBlue (some)'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C',airlines:['Delta Air Lines','United Airlines','Spirit Airlines','Frontier Airlines'],doors:['Door C1','Door C2','Door C3','Door C4']},
    {name:'Terminal E (International)',airlines:['British Airways','Air France','KLM','Aer Lingus','Lufthansa','Air Canada','WestJet','Norse Atlantic','LOT Polish'],doors:['Door E1','Door E2','Door E3','Door E4']}
  ]},
  /* WASHINGTON */
  {code:'SEA',name:'Seattle-Tacoma International',cityState:'Seattle, WA',surcharge:6,lat:47.4502,lng:-122.3088,terminals:[
    {name:'Main — Concourse A/B (North)',airlines:['Alaska Airlines','Horizon Air','Condor'],doors:['North Baggage — Door N1','North Baggage — Door N2','North Baggage — Door N3']},
    {name:'Main — Concourse C/D (Central)',airlines:['Delta Air Lines','Southwest Airlines','Spirit Airlines','Frontier Airlines'],doors:['Central Baggage — Door C1','Central Baggage — Door C2','Central Baggage — Door C3']},
    {name:'Main — Concourse S (South/Intl)',airlines:['United Airlines','American Airlines','Air Canada','British Airways','Korean Air','Japan Airlines','WestJet'],doors:['South Baggage — Door S1','South Baggage — Door S2','South Baggage — Door S3']}
  ]},
  /* MARYLAND/VIRGINIA */
  {code:'BWI',name:'Baltimore/Washington Intl',cityState:'Baltimore, MD',surcharge:5,lat:39.1774,lng:-76.6684,terminals:[
    {name:'Terminal A',airlines:['Southwest Airlines','Sun Country'],doors:['Door A1','Door A2']},
    {name:'Terminal B',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C',airlines:['American Airlines','Alaska Airlines'],doors:['Door C1','Door C2']},
    {name:'Terminal D',airlines:['Delta Air Lines','United Airlines','Air Canada'],doors:['Door D1','Door D2','Door D3']},
    {name:'Terminal E (International)',airlines:['British Airways','Icelandair','WestJet','Condor'],doors:['Door E1','Door E2']}
  ]},
  {code:'DCA',name:'Ronald Reagan Washington National',cityState:'Arlington, VA',surcharge:5,lat:38.8512,lng:-77.0402,terminals:[
    {name:'Terminal A',airlines:['Southwest Airlines','Frontier Airlines'],doors:['Door A1','Door A2']},
    {name:'Terminal B',airlines:['American Airlines','Alaska Airlines','JetBlue Airways','Sun Country'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C',airlines:['Delta Air Lines','United Airlines','Air Canada','Spirit Airlines'],doors:['Door C1','Door C2','Door C3']}
  ]},
  /* PENNSYLVANIA */
  {code:'PHL',name:'Philadelphia International',cityState:'Philadelphia, PA',surcharge:5,lat:39.8729,lng:-75.2437,terminals:[
    {name:'Terminal A (International)',airlines:['British Airways','Air Canada','Lufthansa','Aer Lingus'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['American Airlines'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal C',airlines:['American Airlines'],doors:['Door C1','Door C2']},
    {name:'Terminal D',airlines:['American Airlines (regional)','Delta Air Lines'],doors:['Door D1','Door D2']},
    {name:'Terminal E',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines'],doors:['Door E1','Door E2','Door E3']},
    {name:'Terminal F',airlines:['United Airlines','Alaska Airlines','Sun Country'],doors:['Door F1','Door F2','Door F3']}
  ]},
  {code:'PIT',name:'Pittsburgh International',cityState:'Pittsburgh, PA',surcharge:4,lat:40.4915,lng:-80.2329,terminals:[
    {name:'Airside Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Door A1','Door A2']},
    {name:'Airside Terminal — Concourse B',airlines:['Southwest Airlines','Frontier Airlines','Spirit Airlines','Sun Country'],doors:['Door B1','Door B2','Door B3']}
  ]},
  /* NORTH CAROLINA */
  {code:'CLT',name:'Charlotte Douglas International',cityState:'Charlotte, NC',surcharge:5,lat:35.2144,lng:-80.9473,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['American Airlines','American Eagle'],doors:['Door A1','Door A2','Door A3','Door A4']},
    {name:'Main Terminal — Concourse B',airlines:['American Airlines'],doors:['Door B1','Door B2','Door B3']},
    {name:'Main Terminal — Concourse C',airlines:['Southwest Airlines','Delta Air Lines','United Airlines','Spirit Airlines','Frontier Airlines'],doors:['Door C1','Door C2','Door C3']},
    {name:'Main Terminal — Concourse E (Intl)',airlines:['British Airways','Air Canada','Lufthansa','WestJet','Aeromexico'],doors:['Door E1','Door E2']}
  ]},
  {code:'RDU',name:'Raleigh-Durham International',cityState:'Raleigh, NC',surcharge:4,lat:35.8776,lng:-78.7875,terminals:[
    {name:'Terminal 1',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines','Sun Country'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 2',airlines:['American Airlines','Delta Air Lines','United Airlines','Alaska Airlines','JetBlue Airways','Air Canada'],doors:['Door 2A','Door 2B','Door 2C','Door 2D']}
  ]},
  /* OHIO */
  {code:'CMH',name:'John Glenn Columbus International',cityState:'Columbus, OH',surcharge:4,lat:39.9980,lng:-82.8919,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['Delta Air Lines','United Airlines','American Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','Frontier Airlines','Spirit Airlines','Sun Country','Allegiant Air'],doors:['Door B1','Door B2','Door B3']}
  ]},
  /* MICHIGAN */
  {code:'DTW',name:'Detroit Metropolitan Wayne County',cityState:'Detroit, MI',surcharge:5,lat:42.2162,lng:-83.3554,terminals:[
    {name:'McNamara Terminal',airlines:['Delta Air Lines','Delta Connection','Air France','KLM','WestJet','Air Canada'],doors:['Door M1','Door M2','Door M3','Door M4']},
    {name:'North Terminal',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines','Sun Country','American Airlines','United Airlines'],doors:['Door N1','Door N2','Door N3']}
  ]},
  /* MINNESOTA */
  {code:'MSP',name:'Minneapolis-Saint Paul Intl',cityState:'Minneapolis, MN',surcharge:5,lat:44.8848,lng:-93.2223,terminals:[
    {name:'Terminal 1 (Lindbergh)',airlines:['Delta Air Lines','United Airlines','American Airlines','Alaska Airlines','JetBlue Airways','Air Canada','British Airways','KLM'],doors:['Door 1A','Door 1B','Door 1C','Door 1D']},
    {name:'Terminal 2 (Humphrey)',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines','Sun Country','Icelandair'],doors:['Door 2A','Door 2B','Door 2C']}
  ]},
  /* MISSOURI */
  {code:'STL',name:'St. Louis Lambert International',cityState:'St. Louis, MO',surcharge:4,lat:38.7487,lng:-90.3700,terminals:[
    {name:'Terminal 1',airlines:['Southwest Airlines','Delta Air Lines','American Airlines','Spirit Airlines'],doors:['Door 1A','Door 1B','Door 1C']},
    {name:'Terminal 2',airlines:['United Airlines','Frontier Airlines','Sun Country','Allegiant Air'],doors:['Door 2A','Door 2B','Door 2C']}
  ]},
  {code:'MCI',name:'Kansas City International',cityState:'Kansas City, MO',surcharge:4,lat:39.2976,lng:-94.7139,terminals:[
    {name:'New Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','Alaska Airlines','Spirit Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'New Terminal — Concourse B',airlines:['Southwest Airlines','United Airlines','Frontier Airlines','Sun Country'],doors:['Door B1','Door B2','Door B3']}
  ]},
  /* LOUISIANA */
  {code:'MSY',name:'Louis Armstrong New Orleans Intl',cityState:'New Orleans, LA',surcharge:5,lat:29.9934,lng:-90.2580,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Main Terminal — Concourse B',airlines:['American Airlines','Delta Air Lines','United Airlines','Air Canada'],doors:['Door B1','Door B2','Door B3','Door B4']}
  ]},
  /* INDIANA */
  {code:'IND',name:'Indianapolis International',cityState:'Indianapolis, IN',surcharge:4,lat:39.7173,lng:-86.2944,terminals:[
    {name:'H. Weir Cook Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Door A1','Door A2']},
    {name:'H. Weir Cook Terminal — Concourse B',airlines:['Southwest Airlines','Frontier Airlines','Spirit Airlines','Allegiant Air','Sun Country'],doors:['Door B1','Door B2','Door B3']}
  ]},
  /* TENNESSEE */
  {code:'BNA',name:'Nashville International',cityState:'Nashville, TN',surcharge:5,lat:36.1245,lng:-86.6782,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['Southwest Airlines','Sun Country','Breeze Airways'],doors:['Door A1','Door A2','Door A3']},
    {name:'Main Terminal — Concourse B',airlines:['American Airlines','Delta Air Lines','United Airlines','JetBlue Airways','Spirit Airlines','Frontier Airlines'],doors:['Door B1','Door B2','Door B3','Door B4']},
    {name:'Main Terminal — Concourse C (Intl)',airlines:['British Airways','Air Canada','WestJet','Aeromexico'],doors:['Door C1','Door C2']}
  ]},
  {code:'MEM',name:'Memphis International',cityState:'Memphis, TN',surcharge:4,lat:35.0424,lng:-89.9767,terminals:[
    {name:'Terminal A',airlines:['Delta Air Lines','American Airlines','Spirit Airlines'],doors:['Door A1','Door A2','Door A3']},
    {name:'Terminal B',airlines:['Southwest Airlines','Frontier Airlines','Allegiant Air'],doors:['Door B1','Door B2']}
  ]},
  /* UTAH */
  {code:'SLC',name:'Salt Lake City International',cityState:'Salt Lake City, UT',surcharge:5,lat:40.7899,lng:-111.9791,terminals:[
    {name:'Terminal 1 — Concourse A',airlines:['Delta Air Lines','Delta Connection'],doors:['Door A1','Door A2','Door A3','Door A4']},
    {name:'Terminal 1 — Concourse B',airlines:['Delta Air Lines','Air France','KLM'],doors:['Door B1','Door B2','Door B3']},
    {name:'Terminal 2 — Concourse C',airlines:['Southwest Airlines','American Airlines','United Airlines','Alaska Airlines','Spirit Airlines','Frontier Airlines','JetBlue Airways'],doors:['Door C1','Door C2','Door C3','Door C4']}
  ]},
  /* KENTUCKY */
  {code:'CVG',name:'Cincinnati/Northern Kentucky Intl',cityState:'Hebron, KY',surcharge:4,lat:39.0488,lng:-84.6678,terminals:[
    {name:'Terminal 1',airlines:['Delta Air Lines','Delta Connection','Aeromexico'],doors:['Door 1A','Door 1B']},
    {name:'Terminal 2',airlines:['American Airlines','United Airlines','Spirit Airlines'],doors:['Door 2A','Door 2B','Door 2C']},
    {name:'Terminal 3',airlines:['Southwest Airlines','Frontier Airlines','Allegiant Air','Sun Country'],doors:['Door 3A','Door 3B','Door 3C']}
  ]},
  /* CONNECTICUT */
  {code:'BDL',name:'Bradley International',cityState:'Windsor Locks, CT',surcharge:4,lat:41.9389,lng:-72.6833,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Door A1','Door A2']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','JetBlue Airways','Spirit Airlines','Frontier Airlines'],doors:['Door B1','Door B2','Door B3']}
  ]},
  /* OREGON */
  {code:'PDX',name:'Portland International',cityState:'Portland, OR',surcharge:5,lat:45.5898,lng:-122.5951,terminals:[
    {name:'Main Terminal — Concourse A (Intl)',airlines:['Alaska Airlines','Condor','British Airways'],doors:['Door A1','Door A2']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','Delta Air Lines','Frontier Airlines'],doors:['Door B1','Door B2','Door B3']},
    {name:'Main Terminal — Concourse C',airlines:['Alaska Airlines','United Airlines','American Airlines','JetBlue Airways','Spirit Airlines'],doors:['Door C1','Door C2','Door C3']},
    {name:'Main Terminal — Concourse D',airlines:['Alaska Airlines','Sun Country','Horizon Air'],doors:['Door D1','Door D2']}
  ]},
  /* ALABAMA */
  {code:'MGM',lab:1,name:'Montgomery Regional Airport',cityState:'Montgomery, AL',surcharge:0,lat:32.3006,lng:-86.3940,terminals:[]},
  {code:'BHM',name:'Birmingham-Shuttlesworth Intl',cityState:'Birmingham, AL',surcharge:4,lat:33.5629,lng:-86.7535,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Arrivals Level 1 — Door 1','Arrivals Level 1 — Door 2']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','Spirit Airlines','Frontier Airlines'],doors:['Arrivals Level 1 — Door 3','Arrivals Level 1 — Door 4']}
  ]},
  {code:'HSV',name:'Huntsville International',cityState:'Huntsville, AL',surcharge:4,lat:34.6372,lng:-86.7751,terminals:[
    {name:'Main Terminal — Concourse A',airlines:['American Airlines','Delta Air Lines','United Airlines'],doors:['Ground Level — Door 1','Ground Level — Door 2']},
    {name:'Main Terminal — Concourse B',airlines:['Southwest Airlines','Allegiant Air'],doors:['Ground Level — Door 3','Ground Level — Door 4']}
  ]},
  {code:'MOB',name:'Mobile Regional Airport',cityState:'Mobile, AL',surcharge:4,lat:30.6912,lng:-88.2428,terminals:[
    {name:'Main Terminal',airlines:['American Airlines','Delta Air Lines','United Airlines','Southwest Airlines'],doors:['Arrivals Curbside — Door 1','Arrivals Curbside — Door 2']}
  ]},
  /* ARIZONA */
  {code:'PHX',name:'Phoenix Sky Harbor International',cityState:'Phoenix, AZ',surcharge:5,lat:33.4343,lng:-112.0116,terminals:[
    {name:'Terminal 3',airlines:['Alaska Airlines','Spirit Airlines','Frontier Airlines','Allegiant Air','Sun Country'],doors:['Door 3A','Door 3B','Door 3C']},
    {name:'Terminal 4',airlines:['American Airlines','Delta Air Lines','United Airlines','Southwest Airlines','JetBlue Airways','Air Canada','British Airways','Aeromexico'],doors:['Door 4A','Door 4B','Door 4C','Door 4D']}
  ]}
];
window.B2_IATA = {
  'ANA':'NH','Aer Lingus':'EI','Aeromexico':'AM','Air Canada':'AC','Air China':'CA','Air France':'AF','Air India':'AI',
  'Alaska Airlines':'AS','Allegiant Air':'G4','American Airlines':'AA','American Eagle':'AA','Avianca':'AV','Bahamasair':'UP',
  'Breeze Airways':'MX','British Airways':'BA','Caribbean Airlines':'BW','Cathay Pacific':'CX','China Southern':'CZ','Condor':'DE',
  'Copa Airlines':'CM','Delta Air Lines':'DL','Delta Connection':'DL','Delta regional':'DL','EVA Air':'BR','Emirates':'EK',
  'Endeavor Air':'9E','Ethiopian Airlines':'ET','Etihad Airways':'EY','Finnair':'AY','Frontier Airlines':'F9','Hawaiian Airlines':'HA',
  'Horizon Air':'AS','Iberia':'IB','Icelandair':'FI','Japan Airlines':'JL','JetBlue':'B6','JetBlue Airways':'B6','KLM':'KL',
  'Korean Air':'KE','LATAM Airlines':'LA','LOT Polish':'LO','Lufthansa':'LH','Norse Atlantic':'N0','Qantas':'QF','Qatar Airways':'QR',
  'Royal Air Maroc':'AT','Royal Jordanian':'RJ','Silver Airways':'3M','Singapore Airlines':'SQ','Southwest Airlines':'WN',
  'Spirit Airlines':'NK','Sun Country':'SY','Swiss':'LX','TAP Air Portugal':'TP','Turkish Airlines':'TK','United Airlines':'UA',
  'United Express':'UA','Virgin America':'VX','Virgin Atlantic':'VS','Viva Aerobus':'VB','Volaris':'Y4','WestJet':'WS'
};
window.B2_PORTS = [
  {id:'port_miami',name:'PortMiami',address:'1015 N America Way, Miami, FL 33132',lat:25.778765,lng:-80.177895,state:'FL'},
  {id:'port_everglades',name:'Port Everglades',address:'1850 Eller Dr, Fort Lauderdale, FL 33316',lat:26.081643,lng:-80.120611,state:'FL'}
];
/* key = vehicle_type que se manda al servidor (igual que book.html: el data-title de la tarjeta);
   app = id de la opción en la app (para los textos); tier = data-tier de book.html */
window.B2_TIERS = [
  {key:'STANDARD',app:'fusion',  tier:'comfort', img:'standard',seats:4,wait:5},
  {key:'COMPACT', app:'camry',   tier:'comfort', img:'compact', seats:4,wait:5},
  {key:'ELECTRIC_PRO',app:'electric_pro',tier:'electric_pro',img:'electric_pro',seats:5,wait:5,quoted:true},
  {key:'PREMIUM', app:'suv_xl',  tier:'premium', img:'premium', seats:6,wait:5},
  {key:'BLACK',   app:'suburban',tier:'vip',     img:'vip',     seats:7,wait:10,vip:true}
];
})();
