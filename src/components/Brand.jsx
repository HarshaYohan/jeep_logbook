import React from 'react';
import { CarFront } from 'lucide-react';

export default function Brand() {
  return <div className="brand"><span className="brand-icon"><CarFront size={23}/></span><span>Jeep Logbook<small>Repair expenses</small></span></div>;
}
