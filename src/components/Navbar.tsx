import React from 'react'
import { Link } from '@tanstack/react-router'
import { LogIn } from 'lucide-react'

export const Navbar = () => {
  return (
    <nav className="navbar">
        <div className="brand">
            <div className="mark">
                <div className="glyph"></div>
            </div>
            <Link to="/">
            <span>Skilld</span>
            </Link>
        </div>
        <div className="actions">
            <Link to="/sign-in/$" className="btn btn-primary">
            <LogIn />
                Sign In
            </Link>
        </div>
    </nav>
  )
}
