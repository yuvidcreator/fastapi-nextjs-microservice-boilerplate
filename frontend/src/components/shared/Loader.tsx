import React from 'react'

interface LoaderProps {
    height?: string;
}

const Loader: React.FC<LoaderProps> = ({ height = "h-screen" }) => {
    return (
        <div className={`flex justify-center items-center ${height}`}>
            <div className="w-10 h-10 border-4 border-gray-300 border-t-primary rounded-full animate-spin"></div>
        </div>
    );
}

export default Loader