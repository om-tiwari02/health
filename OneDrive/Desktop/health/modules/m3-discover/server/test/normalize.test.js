import { normalizeFacility } from '../services/facilities.js'
import { compareFacilities } from '../services/facilities.js'

let passed = 0
let failed = 0
function t(cond, msg) {
  if (cond) {
    passed++
  } else {
    failed++
    console.log(`FAIL: ${msg}`)
  }
}

// Helper: build a raw OSM element (in parseElements output format)
function node(id, tags = {}) {
  return { osmId: id, osmType: 'node', lat: 23.238, lng: 77.382, tags: tags }
}
function way(id, tags = {}) {
  return { osmId: id, osmType: 'way', lat: 23.21, lng: 77.432, tags: tags }
}
function relation(id, tags = {}) {
  return { osmId: id, osmType: 'relation', lat: 23.232, lng: 77.434, tags: tags }
}

const USER_LAT = 23.23
const USER_LNG = 77.41

// ============ Test: Node element ============
console.log('--- Test: Node element ---')
const nNorm = normalizeFacility(node(1, { name: 'Test Hospital' }), USER_LAT, USER_LNG)
t(nNorm.facilityId === 'node/1', 'node facilityId is node/1')
t(nNorm.osmId === 1, 'node osmId is 1')
t(nNorm.osmType === 'node', 'node osmType is node')
t(nNorm.lat === 23.238, 'node lat preserved')
t(nNorm.lng === 77.382, 'node lng preserved')

// ============ Test: Way element ============
console.log('\n--- Test: Way element ---')
const wNorm = normalizeFacility(way(2, { name: 'Test Clinic' }), USER_LAT, USER_LNG)
t(wNorm.facilityId === 'way/2', 'way facilityId is way/2')
t(wNorm.osmId === 2, 'way osmId is 2')
t(wNorm.osmType === 'way', 'way osmType is way')
t(wNorm.lat === 23.21, 'way lat from center')
t(wNorm.lng === 77.432, 'way lng from center')

// ============ Test: Relation element ============
console.log('\n--- Test: Relation element ---')
const rNorm = normalizeFacility(relation(3, { name: 'Test Relation' }), USER_LAT, USER_LNG)
t(rNorm.facilityId === 'relation/3', 'relation facilityId is relation/3')
t(rNorm.osmId === 3, 'relation osmId is 3')
t(rNorm.osmType === 'relation', 'relation osmType is relation')
t(rNorm.lat === 23.232, 'relation lat from center')
t(rNorm.lng === 77.434, 'relation lng from center')

// ============ Test: Missing tags ============
console.log('\n--- Test: Missing tags ---')
const emptyNorm = normalizeFacility(node(4), USER_LAT, USER_LNG)
t(emptyNorm.name === 'Untitled facility', 'missing name defaults to Untitled facility')
t(emptyNorm.phone === null, 'missing phone is null')
t(emptyNorm.website === null, 'missing website is null')
t(emptyNorm.address === null, 'missing address is null')
t(emptyNorm.emergency === null, 'missing emergency is null')
t(emptyNorm.facilityType === null, 'missing facilityType is null')
t(emptyNorm.rating === null, 'missing rating is null')
t(emptyNorm.low === null, 'missing low is null')
t(emptyNorm.high === null, 'missing high is null')
t(emptyNorm.open === null, 'missing open is null')
t(emptyNorm.ayushmanEmpanelled === null, 'missing ayushmanEmpanelled is null')
t(emptyNorm.category === null, 'missing category is null')
t(emptyNorm.why === null, 'missing why is null')
t(emptyNorm.tags instanceof Object, 'tags is an object')
t(emptyNorm.dataSource === 'openstreetmap', 'dataSource is openstreetmap')

// ============ Test: Emergency yes/no/missing ============
console.log('\n--- Test: Emergency yes/no/missing ---')
const normYes = normalizeFacility(node(5, { name: 'H1', emergency: 'yes' }), USER_LAT, USER_LNG)
t(normYes.emergency === true, 'emergency=yes -> true')

const normNo = normalizeFacility(node(6, { name: 'H2', emergency: 'no' }), USER_LAT, USER_LNG)
t(normNo.emergency === false, 'emergency=no -> false')

const normMissing = normalizeFacility(node(7, { name: 'H3' }), USER_LAT, USER_LNG)
t(normMissing.emergency === null, 'emergency missing -> null')

const normUnknown = normalizeFacility(node(8, { name: 'H4', emergency: 'maybe' }), USER_LAT, USER_LNG)
t(normUnknown.emergency === null, 'emergency=maybe -> null')

// ============ Test: km and distanceKm consistency ============
console.log('\n--- Test: km and distanceKm consistency ---')
const normDist = normalizeFacility(node(9, { name: 'H5' }), USER_LAT, USER_LNG)
t(normDist.km === normDist.distanceKm, 'km equals distanceKm')
t(typeof normDist.km === 'number', 'km is a number')
t(typeof normDist.distanceKm === 'number', 'distanceKm is a number')

// ============ Test: Full tag extraction ============
console.log('\n--- Test: Full tag extraction ---')
const normFull = normalizeFacility(
  node(10, {
    name: 'Full Hospital',
    'addr:housenumber': '10',
    'addr:street': 'Main Road',
    'addr:city': 'Bhopal',
    'addr:postcode': '462001',
    phone: '+91-1234567890',
    website: 'http://example.com',
    operator: 'City Health',
    amenity: 'hospital',
    'healthcare:speciality': 'Cardiology, Neurology; Orthopedics',
  }),
  USER_LAT,
  USER_LNG
)
t(normFull.address === '10, Main Road, Bhopal, 462001', 'address joined correctly')
t(normFull.phone === '+91-1234567890', 'phone preserved')
t(normFull.website === 'http://example.com', 'website preserved')
t(normFull.operator === 'City Health', 'operator preserved')
t(normFull.facilityType === 'hospital', 'facilityType from amenity')
t(JSON.stringify(normFull.specialties) === JSON.stringify(['Cardiology', 'Neurology', 'Orthopedics']), 'specialties parsed correctly')
t(normFull.area === 'Bhopal', 'area from addr:city')

// ============ Test: area from addr:suburb fallback ============
console.log('\n--- Test: area from addr:suburb fallback ---')
const normSuburb = normalizeFacility(
  node(11, { name: 'H6', 'addr:suburb': 'Arera Colony' }),
  USER_LAT,
  USER_LNG
)
t(normSuburb.area === 'Arera Colony', 'area from addr:suburb')

// ============ Test: distanceKm calculation ============
console.log('\n--- Test: distanceKm calculation ---')
const normSame = normalizeFacility(node(12, { name: 'Same' }), 23.238, 77.382)
t(normSame.distanceKm === 0, 'distanceKm is 0 for same coordinates')

const normFar = normalizeFacility(node(13, { name: 'Far' }), 28.61, 77.20)
t(normFar.distanceKm > 500 && normFar.distanceKm < 700, `Bhopal to Delhi ~596km, got ${normFar.distanceKm.toFixed(1)}`)

// ============ Test: Mixed-source comparison isolation ============
console.log('\n--- Test: Mixed-source comparison isolation ---')
const osmFacility = normalizeFacility(node(14, { name: 'OSM Hospital' }), USER_LAT, USER_LNG)

// Synthetic facility (simulating what getSyntheticFacility returns)
const syntheticFacility = {
  facilityId: 'F1',
  name: 'Synthetic Hospital',
  dataSource: 'synthetic-demo',
  distanceKm: null,
  km: null,
  area: 'Shyamla Hills',
  category: 'Charity',
  specialties: ['Ophthalmology'],
  services: ['Pharmacy'],
  low: 14500,
  high: 19000,
  open: true,
  rating: 4.7,
  phone: '+91-1111111111',
  address: '10 Main Road',
  website: 'http://synthetic.example.com',
  emergency: true,
  tags: {},
}

const comparison = await compareFacilities([osmFacility, syntheticFacility], 'P1')
t(comparison.facilities.length === 2, 'comparison has 2 facilities')

const osmInComp = comparison.facilities.find((f) => f.dataSource === 'openstreetmap')
const synInComp = comparison.facilities.find((f) => f.dataSource === 'synthetic-demo')

t(osmInComp !== undefined, 'OSM facility present in comparison')
t(synInComp !== undefined, 'Synthetic facility present in comparison')

// OSM facility should have null values, not synthetic values
t(osmInComp.rating === 'Not available', 'OSM rating is Not available')
t(osmInComp.estimatedCost === 'Not available', 'OSM estimatedCost is Not available')
t(osmInComp.open === 'Not available', 'OSM open is Not available')
t(osmInComp.category === 'Not available', 'OSM category is Not available')
t(osmInComp.specialties[0] === 'Not available', 'OSM specialties is Not available')

// Synthetic facility should have real values
t(synInComp.rating === 4.7, 'Synthetic rating is 4.7')
t(synInComp.estimatedCost.low === 14500, 'Synthetic estimatedCost.low is 14500')
t(synInComp.open === true, 'Synthetic open is true')

// dataSource is preserved and not mixed
t(osmInComp.dataSource === 'openstreetmap', 'OSM dataSource preserved')
t(synInComp.dataSource === 'synthetic-demo', 'Synthetic dataSource preserved')

// ============ Results ============
console.log(`\nResults: ${passed} passed, ${failed} failed`)
process.exit(failed > 0 ? 1 : 0)
