import React from 'react';
import { User, Building, Phone, Mail, Globe } from 'lucide-react';
import { UserInfo as UserInfoType, PhoneNumber } from '../types';

interface UserInfoProps {
  userInfo: UserInfoType & {
    phoneMobile?: string | null;
    phoneDirect?: string | null;
    phoneOffice?: string | null;
  };
  className?: string;
  selectedNumber: string | null;
  onNumberSelect: (number: string) => void;
}

const UserInfo: React.FC<UserInfoProps> = ({
  userInfo,
  className = '',
  selectedNumber,
  onNumberSelect,
}) => {
  const { displayName, company, companyUrl, email, clientId, phoneNumbers } = userInfo;

  return (
    <div className="bg-white rounded-lg shadow-md p-4 h-full flex flex-col">
      <div className="flex items-center space-x-4 mb-5">
        <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
          <User className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-gray-900 truncate">
            {userInfo.displayName}
          </h3>
          <p className="text-sm text-gray-500 truncate">{userInfo.email}</p>
        </div>
      </div>

      <div className="space-y-3">
        {userInfo.id && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ID
            </label>
            <p className="text-gray-900 font-mono text-sm">{userInfo.id}</p>
          </div>
        )}

        {clientId && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Client ID
            </label>
            <p className="text-gray-900 font-mono text-sm">{clientId}</p>
          </div>
        )}

        {company && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company
            </label>
            {companyUrl ? (
              <a
                href={companyUrl.startsWith('http') ? companyUrl : `https://${companyUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-700 underline text-sm"
              >
                {company}
              </a>
            ) : (
              <p className="text-gray-900 text-sm">{company}</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex-1 flex flex-col">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Phone Number
          </label>
          <div className="space-y-2 border border-gray-300 rounded-md p-3">
            {phoneNumbers.map((phone) => (
              <button
                key={phone.number}
                onClick={() => onNumberSelect(phone.number)}
                className={`w-full text-left p-3 rounded-md transition-colors duration-200 flex items-center space-x-3 ${
                  selectedNumber === phone.number
                    ? 'bg-blue-100 border-blue-300 text-blue-800 border'
                    : 'bg-white hover:bg-gray-50 border border-gray-200'
                }`}
              >
                <span className="text-base">
                  {phone.label === 'mobile' && '📱'}
                  {phone.label === 'direct' && '☎️'}
                </span>
                <div className="flex-1">
                  <div className="font-mono text-sm font-medium">
                    {phone.number}
                  </div>
                  <div className="text-sm text-gray-500 capitalize">
                    {phone.label}
                  </div>
                </div>
                {selectedNumber === phone.number && (
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserInfo;
