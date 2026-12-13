import { useForm } from 'react-hook-form';
import { UserCheck, UserMinus, UserPlus, Users } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ROLES, teamMemberCreateSchema } from '@opsdesk/shared';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, Select } from '../components/ui/Field.jsx';
import { EmptyState, QueryStatus } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/toast/useToast.js';
import { useCurrentUser } from '../hooks/useCurrentUser.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import {
  useAllTeamMembers,
  useCreateTeamMember,
  useUpdateTeamMember,
} from '../hooks/useTeamMembers.js';

const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: r[0].toUpperCase() + r.slice(1) }));

/** Adds a member. Same Zod rules as the API; a duplicate email (409) is shown on the field. */
function AddMemberForm() {
  const toast = useToast();
  const create = useCreateTeamMember();
  const { setActor, actorId } = useCurrentUser();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: '', email: '', role: 'engineer' },
    resolver: zodResolver(teamMemberCreateSchema),
  });

  const submit = handleSubmit(async (values) => {
    try {
      const member = await create.mutateAsync(values);
      toast.success(`${member.name} added to the team`);
      reset();
      // On an empty database the first member becomes the Acting-as user right away.
      if (!actorId) setActor(member.id);
    } catch (err) {
      if (err?.code === 'CONFLICT') {
        setError('email', {
          type: 'server',
          message: 'A team member with this email already exists',
        });
      } else if (err?.code === 'VALIDATION_ERROR' && err.details?.fieldErrors) {
        for (const [field, messages] of Object.entries(err.details.fieldErrors)) {
          setError(field, { type: 'server', message: messages[0] });
        }
      } else {
        setError('root', { type: 'server', message: err?.message ?? 'Could not add the member' });
      }
    }
  });

  return (
    <section
      aria-labelledby="add-member-heading"
      className="rounded-lg border border-line bg-panel p-5"
    >
      <h2
        id="add-member-heading"
        className="mb-4 flex items-center gap-2 text-sm font-semibold text-fg"
      >
        <UserPlus aria-hidden="true" className="size-4 text-accent" />
        Add a team member
      </h2>
      <form onSubmit={submit} noValidate className="space-y-4">
        {errors.root && (
          <p
            role="alert"
            className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200"
          >
            {errors.root.message}
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_10rem]">
          <Input
            label="Name"
            placeholder="e.g. Sam Rivera"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="Email"
            type="email"
            placeholder="sam@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Select
            label="Role"
            options={ROLE_OPTIONS}
            error={errors.role?.message}
            {...register('role')}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" icon={UserPlus} loading={isSubmitting}>
            Add member
          </Button>
        </div>
      </form>
    </section>
  );
}

function MemberRow({ member, isYou }) {
  const toast = useToast();
  const update = useUpdateTeamMember();

  const change = (changes, success) =>
    update.mutate(
      { id: member.id, changes },
      {
        onSuccess: () => toast.success(success),
        onError: (err) => toast.error(`Could not update ${member.name}: ${err.message}`),
      },
    );

  return (
    <li
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 ${member.isActive ? '' : 'opacity-70'}`}
    >
      <Avatar member={member} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-fg">
          {member.name}
          {isYou && (
            <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-[11px] font-medium text-accent">
              You
            </span>
          )}
          {!member.isActive && (
            <span className="rounded-md bg-slate-400/10 px-1.5 py-0.5 text-[11px] font-medium text-slate-300 ring-1 ring-slate-400/30 ring-inset">
              Deactivated
            </span>
          )}
        </p>
        <p className="truncate text-xs text-subtle">{member.email}</p>
      </div>
      <Select
        aria-label={`Role of ${member.name}`}
        className="w-32"
        value={member.role}
        options={ROLE_OPTIONS}
        disabled={update.isPending}
        onChange={(e) =>
          change({ role: e.target.value }, `${member.name} is now ${e.target.value}`)
        }
      />
      {member.isActive ? (
        <Button
          variant="secondary"
          size="sm"
          icon={UserMinus}
          loading={update.isPending}
          onClick={() => change({ isActive: false }, `${member.name} deactivated`)}
          aria-label={`Deactivate ${member.name}`}
        >
          Deactivate
        </Button>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          icon={UserCheck}
          loading={update.isPending}
          onClick={() => change({ isActive: true }, `${member.name} reactivated`)}
          aria-label={`Reactivate ${member.name}`}
        >
          Reactivate
        </Button>
      )}
    </li>
  );
}

export function TeamPage() {
  useDocumentTitle('Team');
  const members = useAllTeamMembers();
  const { actorId } = useCurrentUser();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Team"
        description="People who can report, triage and be assigned incidents. Deactivated members keep their history but can no longer act or be assigned."
      />
      <AddMemberForm />
      <section aria-labelledby="members-heading" className="space-y-3">
        <h2 id="members-heading" className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Users aria-hidden="true" className="size-4 text-accent" />
          Members
          {members.data?.length > 0 && (
            <span className="rounded-full bg-raised px-1.5 text-xs font-medium text-muted tabular-nums">
              {members.data.length}
            </span>
          )}
        </h2>
        {members.isPending || members.isError ? (
          <QueryStatus
            query={members}
            loadingLabel="Loading team…"
            errorTitle="Could not load the team"
          />
        ) : members.data.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No team members yet"
            message="Add the first member above. You will act as them when reporting and triaging incidents."
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
            {members.data.map((m) => (
              <MemberRow key={m.id} member={m} isYou={m.id === actorId} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
