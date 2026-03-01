// Simple test harness for small helper functions
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exitCode = 1; } else { console.log('PASS:', msg); } }

function datesOverlap(aStart,aEnd,bStart,bEnd){
  const aS=new Date(aStart), aE=new Date(aEnd), bS=new Date(bStart), bE=new Date(bEnd);
  return (aS < bE) && (bS < aE);
}

function updateRoomStatuses(rooms, bookings, today){
  const td = new Date(today);
  return rooms.map(r => {
    const active = bookings.find(b => b.room == r.number && b.status !== 'cancelled' && (new Date(b.checkin) <= td && td < new Date(b.checkout)));
    return Object.assign({}, r, { status: active ? 'occupied' : (r.status === 'maintenance' ? 'maintenance' : 'available') });
  });
}

function occupancyPercent(rooms){
  if(!rooms || rooms.length === 0) return 0;
  const occupied = rooms.filter(r => (r.status||'').toLowerCase() === 'occupied').length;
  return Math.round((occupied / rooms.length) * 100);
}

console.log('Running helper tests...');

// datesOverlap tests
assert(datesOverlap('2025-12-01','2025-12-04','2025-12-03','2025-12-05') === true, 'datesOverlap detects overlapping ranges');
assert(datesOverlap('2025-12-01','2025-12-03','2025-12-03','2025-12-05') === false, 'datesOverlap treats adjacent as non-overlapping');
assert(datesOverlap('2025-12-05','2025-12-10','2025-12-06','2025-12-07') === true, 'datesOverlap within range');
assert(datesOverlap('2025-12-05','2025-12-06','2025-12-06','2025-12-07') === false, 'datesOverlap equal boundary non-overlap');

// updateRoomStatuses tests
const rooms = [ { id:'r1', number:'101', status:'available' }, { id:'r2', number:'102', status:'maintenance' } ];
const bookings = [ { id:'b1', room:'101', checkin:'2025-12-24', checkout:'2025-12-26', status:'booked' } ];
const updated = updateRoomStatuses(rooms, bookings, '2025-12-25');
assert(updated.find(r=>r.number==='101').status === 'occupied', 'updateRoomStatuses marks occupied when booking covers today');
assert(updated.find(r=>r.number==='102').status === 'maintenance', 'updateRoomStatuses preserves maintenance status');

// cancelled booking should not occupy
const bookings2 = [ { id:'b2', room:'101', checkin:'2025-12-24', checkout:'2025-12-26', status:'cancelled' } ];
const updated2 = updateRoomStatuses(rooms, bookings2, '2025-12-25');
assert(updated2.find(r=>r.number==='101').status === 'available', 'cancelled booking does not mark room occupied');

// occupancy percent
const occRooms = [ {number:'101', status:'occupied'}, {number:'102', status:'available'}, {number:'103', status:'occupied'} ];
assert(occupancyPercent(occRooms) === 67, 'occupancyPercent calculates percentage and rounds');

console.log('All tests completed.');
