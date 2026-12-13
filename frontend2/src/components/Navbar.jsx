import React, { useState, useEffect, useCallback } from 'react';
import { GiHamburgerMenu } from 'react-icons/gi';

// Used by both the desktop and the phone menu, in page order.
const SECTIONS = [
    { id: 'main', label: 'Home' },
    { id: 'experience', label: 'Experience' },
    { id: 'education', label: 'Education' },
    { id: 'achievement', label: 'Achievement' },
    { id: 'projects', label: 'Projects' },
    { id: 'certificates', label: 'Certificates' },
    { id: 'publications', label: 'Publications' },
];

function Navbar() {
    // const [colorTheme, setColorTheme] = useState('light');
    const [showMenu, setShowMenu] = useState(false);

    const scrollToComponent = (componentId) => {
        setShowMenu(false);
        const component = document.getElementById(componentId);
        if (component) {
            component.scrollIntoView({
                behavior: 'smooth',
                duration: 2000,
                block: 'start',
                inline: 'nearest',
            });
        }
    };

    const handleWindowResize = useCallback(() => {
        const screenWidth = window.innerWidth;
        if (screenWidth >= 1024 && showMenu) {
            setShowMenu(false);
        }
    }, [showMenu]);

    useEffect(() => {
        window.addEventListener('resize', handleWindowResize);
        return () => {
            window.removeEventListener('resize', handleWindowResize);
        };
    }, [handleWindowResize]);

    return (
        <>
            <div className="flex fixed top-0 w-full z-50 justify-between py-[1rem] pl-[3.5rem] pr-[3.5rem] sm:px-[1.5rem] items-center bg-[#2e8b57;]">
                <button
                    aria-label="Razi, back to top"
                    className="h-[35px] font-[700] text-[1.5rem] leading-none tracking-wider text-black dark:text-white"
                    onClick={() => scrollToComponent('main')}
                >
                    Razi
                </button>
                {!showMenu && (
                    <ul className="hidden lg:flex font-[500] text-black dark:text-white dark:font-[300] text-custom-20 gap-[2rem] xl:gap-[3rem]">
                        {SECTIONS.map(({ id, label }) => (
                            <button
                                key={id}
                                className="tracking-wider hover:after:bg-black dark:hover:after:bg-[#2e8b57;]"
                                onClick={() => scrollToComponent(id)}
                            >
                                {label}
                            </button>
                        ))}
                    </ul>
                )}
                <div className="flex">
                    <div className="lg:hidden absolute top-[1.5rem] right-[3.5rem]">
                        <GiHamburgerMenu
                            className="h-6 w-6 cursor-pointer"
                            onClick={() => setShowMenu(!showMenu)}
                        />
                    </div>
                    {showMenu && (
                        <ul className="flex flex-col font-[500] text-black dark:font-[300] text-custom-20 gap-[2rem] md:gap-[3rem] lg:gap-2rem absolute top-[4.5rem] right-[3.5rem] z-10 bg-[#fdd6cf] p-4 shadow-md rounded">
                            {SECTIONS.map(({ id, label }) => (
                                <button
                                    key={id}
                                    className="tracking-wider hover:after:bg-black dark:hover:after:bg-[#2e8b57;]"
                                    onClick={() => scrollToComponent(id)}
                                >
                                    {label}
                                </button>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </>
    );
}

export default Navbar;
